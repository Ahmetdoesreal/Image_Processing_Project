const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const { execFile } = require('node:child_process');
const { existsSync } = require('node:fs');
const { mkdtemp, rename, rm, stat, writeFile } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { promisify } = require('node:util');
const researchSamples = require('../data/forensic-samples/samples.json');
const library = require('../data/forensic-samples/library.json');
const practiceLessons = require('../data/forensic-samples/practice.json');

const runFile = promisify(execFile);
const projectDir = path.join(__dirname, '..');
const indexPath = path.join(__dirname, 'index.html');
const indexURL = pathToFileURL(indexPath).href;
const imageFilter = { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp', 'tif', 'tiff'] };
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const controlPath = path.join(projectDir, 'outputs', 'control.jpg');
const sampleDirectory = path.join(projectDir, 'data', 'forensic-samples');
const samples = {
  control: { imagePath: controlPath },
  edited: { imagePath: path.join(projectDir, 'outputs', 'edited.jpg'), referencePath: controlPath },
};
for (const item of researchSamples) {
  samples[item.id] = {
    imagePath: path.join(sampleDirectory, item.edited),
    referencePath: path.join(sampleDirectory, item.original),
  };
}

const installedSamples = [];
for (const item of library) {
  const imagePath = path.join(sampleDirectory, 'library', 'edited', path.basename(item.edited));
  const referencePath = path.join(sampleDirectory, 'library', 'original', item.original);
  if (!existsSync(imagePath) || !existsSync(referencePath)) continue;
  samples[item.id] = { imagePath, referencePath };
  installedSamples.push({
    id: item.id, group: item.standout ? 'Large changes · CG-1050' : `${item.method} · CG-1050`, label: item.label,
  });
}
installedSamples.sort((first, second) =>
  Number(second.group.startsWith('Large changes')) - Number(first.group.startsWith('Large changes')));

// Library lessons appear only when both files of the pair are installed.
const availableLessons = practiceLessons.filter((lesson) => samples[lesson.id]?.referencePath);

let window;
let selectedImage;

function selectImage(image) {
  selectedImage = image;
  return { name: path.basename(image.imagePath), hasReference: Boolean(image.referencePath) };
}

function checkSender(event) {
  // Accept requests only from the Electron page that owns the image picker.
  const appFrame = window?.webContents.mainFrame;
  if (!appFrame || event.senderFrame !== appFrame || appFrame.url !== indexURL
      || event.sender !== window.webContents) {
    throw new Error('This request must come from the application window.');
  }
}

ipcMain.handle('image:open', async (event) => {
  checkSender(event);
  const result = await dialog.showOpenDialog(window, {
    title: 'Open image',
    properties: ['openFile'],
    filters: [imageFilter],
  });
  if (result.canceled) return null;
  return selectImage({ imagePath: result.filePaths[0] });
});

ipcMain.handle('image:samples', (event) => {
  checkSender(event);
  return [...researchSamples.map(({ id, group, label }) => ({ id, group, label })), ...installedSamples];
});

ipcMain.handle('image:sample', (event, sample) => {
  checkSender(event);
  if (!Object.hasOwn(samples, sample)) throw new Error('Sample not found.');
  return selectImage(samples[sample]);
});

async function analyzeImage(args) {
  const python = process.env.IMAGE_SPATTER_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  try {
    const { stdout } = await runFile(python, args, {
      cwd: projectDir,
      timeout: 120_000,
      maxBuffer: 24 * 1024 * 1024,
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    });
    return JSON.parse(stdout);
  } catch (error) {
    if (error.code === 'ENOENT' || /ModuleNotFoundError/.test(error.stderr || '')) {
      const launcher = process.platform === 'win32' ? 'run.cmd' : './run.sh';
      throw new Error(`Start with ${launcher} or set IMAGE_SPATTER_PYTHON to a configured environment.`);
    }
    throw new Error(error.stderr?.trim().split('\n').at(-1) || 'Analysis did not complete.');
  }
}

ipcMain.handle('practice:list', (event) => {
  checkSender(event);
  return availableLessons.map(({ id, label }) => ({ id, label }));
});

ipcMain.handle('practice:sample', async (event, id) => {
  checkSender(event);
  const lesson = availableLessons.find((item) => item.id === id);
  if (!lesson) throw new Error('Practice sample not found.');
  const { imagePath, referencePath } = samples[lesson.id];
  const images = await analyzeImage([
    '-m', 'image_spatter.inspection', 'practice', imagePath, referencePath, ...lesson.box.map(String),
  ]);
  return { ...lesson, ...images };
});

ipcMain.handle('image:contrast', (event) => {
  checkSender(event);
  if (!selectedImage) throw new Error('Open an image first.');
  return analyzeImage(['-m', 'image_spatter.inspection', 'contrast', selectedImage.imagePath]);
});

ipcMain.handle('image:analyze', async (event, qualities) => {
  checkSender(event);
  if (!selectedImage) throw new Error('Open an image first.');
  if (!Array.isArray(qualities) || qualities.length !== 2
      || !qualities.every((quality) => Number.isInteger(quality) && quality >= 1 && quality <= 100)) {
    throw new Error('Both JPEG qualities must be integers between 1 and 100.');
  }
  return analyzeImage(['-m', 'image_spatter', selectedImage.imagePath, ...qualities.map(String)]);
});

ipcMain.handle('image:studio', async (event) => {
  checkSender(event);
  if (!selectedImage) throw new Error('Open an image first.');
  return analyzeImage(['-m', 'image_spatter.studio', selectedImage.imagePath, '--skip-block-clones']);
});

ipcMain.handle('image:courseTool', (event, tool, settings) => {
  checkSender(event);
  if (!selectedImage) throw new Error('Open an image first.');
  if (!['tone', 'mask', 'spectrum'].includes(tool) || typeof settings !== 'string' || settings.length > 200) {
    throw new Error('Invalid course tool settings.');
  }
  return analyzeImage(['-m', 'image_spatter.course_tools', selectedImage.imagePath, tool, settings]);
});

ipcMain.handle('image:reference', async (event, useSampleOriginal) => {
  checkSender(event);
  if (!selectedImage) throw new Error('Open an image first.');
  const { imagePath, referencePath } = selectedImage;
  if (useSampleOriginal === true) {
    if (!referencePath) throw new Error('This image has no bundled original.');
    return analyzeImage(['-m', 'image_spatter.reference', imagePath, referencePath]);
  }
  const result = await dialog.showOpenDialog(window, {
    title: 'Choose an earlier copy for comparison',
    properties: ['openFile'],
    filters: [imageFilter],
  });
  if (result.canceled) return null;
  return analyzeImage(['-m', 'image_spatter.reference', imagePath, result.filePaths[0]]);
});

ipcMain.handle('image:metadataRaw', async (event) => {
  checkSender(event);
  if (!selectedImage) throw new Error('Open an image first.');
  return analyzeImage(['-m', 'image_spatter.raw_metadata', selectedImage.imagePath]);
});

async function isInputFile(inputPath, outputPath) {
  if (!inputPath) return false;
  if (path.resolve(inputPath) === path.resolve(outputPath)) return true;
  try {
    // Two spellings can identify one file on a case-insensitive filesystem.
    const input = await stat(inputPath, { bigint: true });
    const output = await stat(outputPath, { bigint: true });
    return input.ino !== 0n && input.ino === output.ino && input.dev === output.dev;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

ipcMain.handle('image:saveComparison', async (event, bytes) => {
  checkSender(event);
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength > 8 * 1024 * 1024) {
    throw new Error('The PNG is invalid or too large.');
  }
  const png = Buffer.from(bytes);
  if (!png.subarray(0, pngSignature.length).equals(pngSignature)) {
    throw new Error('Could not create a valid PNG.');
  }

  const inputPath = selectedImage?.imagePath;
  const result = await dialog.showSaveDialog(window, {
    defaultPath: 'image-spatter-comparison.png',
    filters: [{ name: 'PNG image', extensions: ['png'] }],
  });
  if (result.canceled || !result.filePath) return null;
  if (path.extname(result.filePath).toLowerCase() !== '.png') {
    throw new Error('The filename must end in .png.');
  }
  if (await isInputFile(inputPath, result.filePath)) {
    throw new Error('Choose a different filename to protect the input image.');
  }

  // Write a complete PNG before moving it into the location the user chose.
  const staging = await mkdtemp(path.join(path.dirname(result.filePath), '.image-spatter-'));
  try {
    const temporaryPng = path.join(staging, 'comparison.png');
    await writeFile(temporaryPng, png);
    await rename(temporaryPng, result.filePath);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  return path.basename(result.filePath);
});

function createWindow() {
  selectedImage = undefined;
  window = new BrowserWindow({
    width: 1320,
    height: 880,
    minWidth: 720,
    minHeight: 570,
    autoHideMenuBar: true,
    backgroundColor: '#f0f3ed',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.loadFile(indexPath);
  window.on('closed', () => { window = undefined; });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (!window) createWindow(); });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
