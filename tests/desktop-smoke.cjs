const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { existsSync, mkdtempSync } = require('node:fs');
const { rm } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.join(__dirname, '..');
const verified = require('../data/forensic-samples/verified.json');
assert.equal(new Set(verified.map(({ id }) => id)).size, verified.length, 'Sample IDs must be distinct');
assert.equal(new Set(verified.map(({ label }) => label)).size, verified.length, 'Sample names must be distinct');
for (const { file, example } of verified) {
  assert.ok(existsSync(path.join(root, file)), file);
  assert.ok(example.tool && example.explanation && example.difficulty, file);
  const [x, y, width, height] = example.box;
  assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 1 && y + height <= 1, file);
}
const windows = process.platform === 'win32';
const mac = process.platform === 'darwin';
const profile = mkdtempSync(path.join(os.tmpdir(), 'image-spatter-test-'));
const flags = ['--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  '--disable-gpu', '--user-data-dir=' + profile];
// Hosted Ubuntu restricts the Chromium namespace sandbox in test jobs.
if (process.platform === 'linux' && process.env.GITHUB_ACTIONS === 'true') flags.push('--no-sandbox');
const child = windows
  ? spawn('cmd.exe', ['/d', '/c', 'run.cmd', ...flags], { cwd: root })
  : spawn(path.join(root, 'run.sh'), flags, { cwd: root, detached: true });

let log = '';
let socket;
let launchError;
child.once('error', (error) => { launchError = error; });
for (const stream of [child.stdout, child.stderr]) {
  stream.on('data', (chunk) => { log = (log + chunk).slice(-20000); });
}

async function wait(check, description, timeout = 20000) {
  const deadline = Date.now() + timeout;
  do {
    const result = await check();
    if (result) return result;
    if (launchError) throw launchError;
    if (child.exitCode !== null) throw new Error('Launcher exited with code ' + child.exitCode);
    await delay(100);
  } while (Date.now() < deadline);
  throw new Error('Timed out waiting for ' + description);
}

async function checkDesktop() {
  const port = await wait(() => log.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1],
                          'Electron startup', 240000);
  const page = await wait(async () => {
    const response = await fetch('http://127.0.0.1:' + port + '/json/list').catch(() => null);
    if (!response?.ok) return;
    const pages = await response.json();
    return pages.find((target) => target.url.endsWith('/desktop/index.html'));
  }, 'the app page');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const reply = JSON.parse(data);
    pending.get(reply.id)?.(reply);
  });

  async function evaluate(expression) {
    const id = ++sequence;
    const reply = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('Electron did not answer the test command.'));
      }, 20000);
      pending.set(id, (result) => {
        clearTimeout(timer);
        pending.delete(id);
        resolve(result);
      });
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate',
        params: { expression, returnByValue: true, awaitPromise: true } }));
    });
    assert.ok(!reply.error && !reply.result.exceptionDetails, JSON.stringify(reply));
    return reply.result.result.value;
  }

  await wait(() => evaluate('typeof showWorkspace === "function"'), 'renderer scripts');
  assert.equal(await evaluate('byId("open").getAttribute("aria-keyshortcuts")'), mac ? 'Meta+O' : 'Control+O');
  assert.equal(await evaluate('document.querySelector("[data-workspace=comparison]").getAttribute("aria-keyshortcuts")'),
               'Control+Shift+3');
  await wait(() => evaluate('sampleCatalog.length > 0'), 'sample library');
  assert.deepEqual(await evaluate('sampleCatalog.map(({id}) => id)'), verified.map(({ id }) => id));
  assert.equal(await evaluate('sample.querySelector("optgroup").label'), 'Single-image demos');
  await evaluate('sampleSearch.value = "typewriter"; sampleSearch.dispatchEvent(new Event("input"))');
  assert.match(await evaluate('sampleStatus.textContent'), /No samples match/);
  await evaluate('sampleSearch.focus(); sampleSearch.value = "arena easy"; sampleSearch.dispatchEvent(new Event("input"))');
  assert.equal(await evaluate('sample.options.length'), 2);
  assert.equal(await evaluate('sample.options[1].textContent'), 'Repeated traffic by the arena · Easy');
  assert.equal(await evaluate('lastResult'), undefined);
  await evaluate('sampleSearch.dispatchEvent(new KeyboardEvent("keydown", {key:"Enter"}))');
  await wait(() => evaluate('lastResult?.name === "Im53_cm1.jpg" && !analyze.disabled'), 'sample selected by search', 60000);
  assert.equal(await evaluate('sample.value'), 'cg-053-cm1');
  assert.ok(await evaluate('lastResult.duplicates.some(pair => pair.matches >= 12)'));
  await evaluate('sampleCategory.value = "Retouching"; sampleCategory.dispatchEvent(new Event("change"))');
  assert.match(await evaluate('sampleStatus.textContent'), /No samples match/);
  assert.equal(await evaluate('lastResult.name'), 'Im53_cm1.jpg');
  await evaluate('sampleSearch.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape"}))');
  assert.ok(await evaluate('sample.options.length > 1'));
  await evaluate('sampleCategory.value = ""; sampleCategory.dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('sample.value'), 'cg-053-cm1');
  await evaluate('showWorkspace("comparison"); sampleSearch.focus(); sampleSearch.value = "grass patch subtle"; sampleSearch.dispatchEvent(new Event("input"))');
  assert.equal(await evaluate('sample.options[1].value'), 'cg-028-cm1');
  const hasEarlyPreview = await evaluate(`
    new Promise((resolve) => {
      const observer = new MutationObserver(() => {
        if (byId('example-panel').hidden) return;
        observer.disconnect();
        clearTimeout(timer);
        resolve(!lastResult && analysisPending && activeWorkspace === 'review'
          && Boolean(gallery.querySelector('.example-mark')));
      });
      const timer = setTimeout(() => { observer.disconnect(); resolve(false); }, 5000);
      observer.observe(byId('example-panel'), { attributes: true, attributeFilter: ['hidden'] });
      sampleSearch.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    })
  `);
  assert.ok(hasEarlyPreview, 'Show the documented box while analysis runs');
  await wait(() => evaluate('lastResult?.name === "Im28_cm1.jpg" && !analyze.disabled'), 'grass example', 60000);
  assert.equal(await evaluate('hasSampleOriginal'), false);
  assert.equal(await evaluate('reviewItems[selectedFinding]?.tool'), 'blocks');
  assert.ok(await evaluate('!byId("review-weaker").hidden && byId("review-weaker").open'));
  assert.ok(await evaluate('Boolean(gallery.querySelector(".example-mark") && gallery.querySelector(".review-markers"))'));
  await evaluate('byId("example-zoom").click()');
  assert.ok(await evaluate('document.activeElement === viewport && zoom.valueAsNumber > 100'));
  const firstPan = await evaluate('panX');
  await evaluate('viewport.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }))');
  assert.ok(await evaluate('panX') > firstPan);
  await evaluate('resetView.click()');
  assert.equal(await evaluate('zoom.valueAsNumber'), 100);
  await evaluate('byId("example-tool").click()');
  assert.equal(await evaluate('studioTool.value'), 'blocks');
  assert.ok(await evaluate('byId("example-panel").hidden'));
  await evaluate('sampleSearch.dispatchEvent(new KeyboardEvent("keydown", {key:"Escape"}))');
  await evaluate('showWorkspace("review")');
  await evaluate('byId("start-sample").click()');
  await wait(() => evaluate('lastResult?.review.findings.some(finding => finding.agreement)'), 'copy-move review');
  assert.ok(await evaluate('!byId("example-panel").hidden && selectedExample.title.includes("Astronaut badge")'));
  await wait(() => evaluate('!byId("review-crops").hidden'), 'marked close-ups');
  assert.ok(await evaluate('!byId("review-method-label").hidden && shownFinding().tool === "features"'));
  await evaluate('reviewMethod.value = "blocks"; reviewMethod.dispatchEvent(new Event("change"))');
  await wait(() => evaluate('!byId("review-crops").hidden && shownFinding().tool === "blocks"'), 'block close-ups');
  assert.ok(await evaluate('shownFinding().regions === reviewItems[selectedFinding].blockRegions'));
  await evaluate('byId("review-inspect").click()');
  assert.equal(await evaluate('studioTool.value'), 'blocks');
  await evaluate('showWorkspace("review")');
  await evaluate('document.querySelector("[data-inspect-tool=reference]").click(); byId("reference-sample").click()');
  await wait(() => evaluate('referenceResult?.regions.length > 0'), 'reference analysis');
  await evaluate('document.dispatchEvent(new KeyboardEvent("keydown", {code:"Digit3",ctrlKey:true,shiftKey:true}))');
  assert.equal(await evaluate('activeWorkspace'), 'comparison');
  assert.ok(await evaluate('comparisonPng(lastResult, 1).then(png => png.byteLength > 5000)'));
  assert.ok(await evaluate('gallery.querySelector(".heatmap:not([hidden])").src === lastResult.results[0].heatmap'));
  await evaluate('elaRange.value = "5"; elaRange.dispatchEvent(new Event("change"))');
  assert.ok(await evaluate('gallery.querySelector(".heatmap:not([hidden])").src === lastResult.results[0].detailHeatmap'));
  assert.equal(await evaluate('byId("ela-scale-text").textContent'), 'ELA color scale 0–5');
  assert.ok(await evaluate('comparisonPng(lastResult, 1, 5).then(png => png.byteLength > 5000)'));
  await evaluate('inspectWithTool("histogram")');
  await wait(() => evaluate('!byId("histogram-panel").hidden'), 'histogram preview');
  await evaluate('inspectWithTool("contrast")');
  await wait(() => evaluate('!byId("contrast-pair").hidden'), 'contrast preview');
  for (const tool of ['tone', 'mask', 'spectrum']) {
    await evaluate(`inspectWithTool('${tool}')`);
    await wait(() => evaluate(`!!courseResults.get('${tool}')?.result`), tool + ' preview');
  }
  assert.ok(await evaluate('!byId("spectrum-panel").hidden && gallery.querySelectorAll("figure").length === 1'));
  await evaluate('inspectWithTool("mask"); byId("mask-method").value = "manual"; showCourseInputs("mask"); byId("mask-cutoff").value = "90"; courseForm.requestSubmit()');
  await wait(() => evaluate('courseResults.get("mask")?.result?.cutoff === 90'), 'manual cutoff update');
  await evaluate('document.querySelector("[data-workspace=practice]").click()');
  await wait(() => evaluate('practiceSample.value === "edited" && !practiceContent.hidden'), 'practice image');
  assert.deepEqual(await evaluate('[...practiceSample.options].map(option => option.value)'), verified.map(({ id }) => id));
  assert.equal(await evaluate('practiceContent.querySelectorAll("img").length'), 1);
  await evaluate('practiceSample.value = "cg-041"; practiceSample.dispatchEvent(new Event("change"))');
  await wait(() => evaluate('byId("practice-title").textContent === "Tower above the houses" && !practiceContent.hidden'),
    'verified practice region');
  await evaluate('byId("practice-review").click()');
  await wait(() => evaluate('lastResult?.name === "Im41_cmfr1.jpg" && gallery.hasAttribute("data-example-map")'),
    'practice sample analysis', 60000);
  assert.ok(await evaluate('gallery.querySelector(".heatmap:not([hidden])").src === lastResult.results[0].detailHeatmap'));
  console.log('Desktop smoke passed on ' + process.platform + '/' + process.arch);
}

checkDesktop().catch((error) => {
  console.error(log, error);
  process.exitCode = 1;
}).finally(async () => {
  socket?.close();
  if (windows && child.pid && child.exitCode === null) {
    spawnSync('taskkill.exe', ['/T', '/F', '/PID', String(child.pid)], { stdio: 'ignore' });
  } else if (child.pid && child.exitCode === null) {
    try { process.kill(-child.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});
