const workspaceButtons = [...document.querySelectorAll('[data-workspace]')];
const workspaceHeadings = {
  review: ['Review', 'Find areas and file notes worth a closer look.'],
  studio: ['Forensics Studio', 'Examine the same photo with individual inspection tools.'],
  comparison: ['ELA comparison', 'See how two JPEG save settings change the same photo.'],
  practice: ['Practice', 'Explore verified edits and open each photo with the analysis tools.'],
};

function renderWorkspace() {
  const reviewing = activeWorkspace === 'review';
  const studio = activeWorkspace === 'studio';
  const tool = studioTool.value;
  const course = studio && courseTools.has(tool);
  const practice = isPracticeActive();
  byId('analysis-toolbar').hidden = reviewing || practice || course;
  byId('analysis-inspection').hidden = practice;
  if (practice) {
    evidence.hidden = true;
    return;
  }
  const result = lastResult;
  const example = reviewing ? selectedExample : undefined;
  setStudioImage(result);
  byId('filename').closest('.inspection-top').hidden = !selectedName;
  byId('start-panel').hidden = Boolean(result) || analysisPending;
  byId('view-controls').hidden = !result && !example;
  byId('overlay-label').hidden = reviewing || (studio && tool === 'spectrum');
  byId('ela-range-label').hidden = !result || reviewing || (studio && !tool.startsWith('ela-'));
  byId('ela-scale-text').textContent = `ELA color scale 0–${elaRange.value}`;
  byId('opacity-controls').hidden = byId('overlay-label').hidden;
  byId('review-panel').hidden = !reviewing || !result || Boolean(example?.sourceBox || example?.tool.startsWith('ela-'));
  byId('studio-controls').closest('.inspection').classList.toggle('review-mode', reviewing);
  viewport.closest('.studio-workarea').hidden = !result && !example;
  byId('studio-controls').hidden = !studio || !result;
  save.textContent = studio ? 'Save ELA PNG' : 'Save PNG';
  gallery.classList.toggle('studio', studio);
  gallery.removeAttribute('data-example-map');
  gallery.removeAttribute('data-example-evidence');
  gallery.toggleAttribute('data-course-tool', course);
  viewport.classList.toggle('studio', studio);
  gallery.classList.toggle('hide-duplicates', !studio && !reviewing && !duplicateToggle.checked);
  gallery.dataset.layout = studio ? (tool === 'spectrum' ? 'split' : studioLayout.value) : activeWorkspace;
  renderStudioControls(tool, result, studio);
  renderExamplePanel(example, result);

  if (result) {
    gallery.style.setProperty('--image-ratio', result.width / result.height);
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
      renderStudioGallery(panel('Input', result.preview), tool, result);
    } else {
      gallery.classList.remove('single-view');
      const source = panel('Input', result.preview);
      const maps = result.results.map((item) => panel(`JPEG quality ${item.quality}`, result.preview,
        { ...item, heatmap: elaHeatmap(item, Number(elaRange.value)) }));
      gallery.replaceChildren(source, ...maps);
      renderFindings(result, source.querySelector('.picture-content'));
    }
  } else if (example) {
    gallery.style.setProperty('--image-ratio', example.ratio);
    gallery.classList.add('single-view');
    gallery.replaceChildren(reviewPhoto(example.preview));
  }
  syncView();
}

function showWorkspace(workspace, focus = false) {
  activeWorkspace = workspace;
  const [title, description] = workspaceHeadings[workspace];
  byId('workspace-title').textContent = title;
  byId('workspace-intro').textContent = description;
  for (const button of workspaceButtons) {
    if (button.dataset.workspace === workspace) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  showPractice(workspace === 'practice');
  renderWorkspace();
  if (focus) byId('workspace-title').focus();
}

function inspectWithTool(tool) {
  studioTool.value = tool;
  showWorkspace('studio');
  studioTool.focus();
}

for (const button of workspaceButtons) {
  button.addEventListener('click', () => showWorkspace(button.dataset.workspace, true));
}
for (const button of document.querySelectorAll('[data-inspect-tool]')) {
  button.addEventListener('click', () => {
    inspectionFinding = undefined;
    inspectWithTool(button.dataset.inspectTool);
  });
}

const shortcutHelp = byId('shortcuts-open');
const shortcutDialog = byId('shortcuts-dialog');
const mac = /Mac/.test(navigator.platform);
let shortcutReturnFocus;

const shortcuts = new Map([
  ['KeyO', [open, 'O', () => open.click()]],
  ...workspaceButtons.map((button, index) => [
    `Digit${index + 1}`, [button, `Shift+${index + 1}`, () => showWorkspace(button.dataset.workspace, true)],
  ]),
  ['KeyI', [viewport, 'Shift+I', () => viewport.focus()]],
  ['Digit0', [resetView, 'Shift+0', () => resetPosition()]],
]);
function usesCommand(keys) {
  // macOS reserves Command + Shift + 3 and 4 for screenshots.
  return mac && keys === 'O';
}

for (const label of document.querySelectorAll('kbd[data-key]')) {
  const keys = label.dataset.key.toUpperCase().replace('SHIFT', 'Shift');
  label.textContent = [usesCommand(keys) ? '⌘' : 'Ctrl', ...keys.split('+')].join(' + ');
}
for (const [element, keys] of shortcuts.values()) {
  element.setAttribute('aria-keyshortcuts', `${usesCommand(keys) ? 'Meta' : 'Control'}+${keys}`);
}
shortcutHelp.setAttribute('aria-keyshortcuts', 'F1');
function showShortcutGuide() {
  if (shortcutDialog.open) return;
  shortcutReturnFocus = document.activeElement;
  shortcutDialog.showModal();
}
shortcutHelp.addEventListener('click', showShortcutGuide);
shortcutDialog.addEventListener('close', () => shortcutReturnFocus?.focus());

document.addEventListener('keydown', (event) => {
  if (event.repeat || event.defaultPrevented) return;
  if (event.key === 'F1' && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
    event.preventDefault();
    showShortcutGuide();
    return;
  }
  if (shortcutDialog.open || event.altKey) return;
  const action = shortcuts.get(event.code);
  if (!action || event.shiftKey !== action[1].startsWith('Shift+')) return;
  const command = usesCommand(action[1]);
  if (event.metaKey !== command || event.ctrlKey === command) return;
  if (action[0].disabled || action[0].closest('[hidden]')) return;
  event.preventDefault();
  action[2]();
});
