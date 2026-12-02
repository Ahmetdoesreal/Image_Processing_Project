const courseTools = new Set(['tone', 'mask', 'spectrum']);
const courseResults = new Map();
const courseForm = byId('course-settings');
const gammaInput = byId('gamma-value');
const cutoffInput = byId('mask-cutoff');

function courseSettings(tool) {
  if (tool === 'tone') {
    const mode = byId('tone-method').value;
    return mode === 'gamma' ? { mode, gamma: gammaInput.valueAsNumber } : { mode };
  }
  if (tool === 'mask') {
    const mode = byId('mask-method').value;
    const settings = { mode, invert: byId('mask-invert').checked, close_gaps: byId('mask-gaps').checked };
    if (mode === 'manual') settings.cutoff = cutoffInput.valueAsNumber;
    return settings;
  }
  return {};
}

function showCourseInputs(tool) {
  byId('tone-settings').hidden = tool !== 'tone';
  byId('mask-settings').hidden = tool !== 'mask';
  gammaInput.disabled = tool !== 'tone' || byId('tone-method').value !== 'gamma';
  cutoffInput.disabled = tool !== 'mask' || byId('mask-method').value !== 'manual';
  byId('gamma-label').hidden = gammaInput.disabled;
  byId('cutoff-label').hidden = cutoffInput.disabled;
}

async function loadCourseTool(tool) {
  if (courseResults.get(tool)?.loading || !lastResult) return;
  const settings = courseSettings(tool);
  const entry = { settings, loading: true };
  courseResults.set(tool, entry);
  try {
    entry.result = await window.imageSpatter.courseTool(tool, settings);
  } catch (error) {
    entry.error = errorText(error);
  } finally {
    entry.loading = false;
    if (courseResults.get(tool) === entry && activeWorkspace === 'studio' && studioTool.value === tool) {
      renderWorkspace();
    }
  }
}

function renderCourseControls(tool, visible) {
  showCourseInputs(visible ? tool : '');
  if (visible && !courseResults.has(tool) && courseForm.checkValidity()) loadCourseTool(tool);
  const entry = visible ? courseResults.get(tool) : undefined;
  const spectrum = tool === 'spectrum' && entry?.result;
  const status = byId('course-status');
  byId('spectrum-panel').hidden = !spectrum;
  if (spectrum) {
    const { preview, width, height } = entry.result;
    byId('spectrum-image').src = preview;
    byId('spectrum-size').textContent = `Analyzed preview: ${width} × ${height} pixels. Slow changes are near the center.`;
  }
  courseForm.hidden = !visible || (tool === 'spectrum' && !entry?.error);
  byId('course-apply').disabled = Boolean(entry?.loading);
  byId('course-apply').textContent = tool === 'spectrum' ? 'Retry' : 'Apply';
  status.hidden = !entry?.loading && !entry?.error;
  status.textContent = entry?.loading ? 'Preparing the preview…' : entry?.error || '';
  status.classList.toggle('error', Boolean(entry?.error));
}

function coursePanel(tool, source) {
  const entry = courseResults.get(tool);
  if (!entry?.result) return null;
  const { result, settings } = entry;
  if (tool === 'tone') {
    const caption = settings.mode === 'gamma' ? `Gamma ${settings.gamma}` : 'Equalized brightness histogram';
    return panel('Adjusted brightness', source.preview, { heatmap: result.preview, caption });
  }
  const cutoff = result.cutoff === null ? 'Local mean' : `Cutoff ${result.cutoff}`;
  const caption = `${cutoff} · ${result.coverage.toFixed(1)}% of preview selected in white`;
  return panel('Brightness mask', source.preview, { heatmap: result.preview, caption });
}

for (const id of ['tone-method', 'mask-method']) {
  byId(id).addEventListener('change', () => showCourseInputs(studioTool.value));
}
courseForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadCourseTool(studioTool.value);
  renderWorkspace();
});
