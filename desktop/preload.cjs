const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('imageSpatter', {
  open: () => ipcRenderer.invoke('image:open'),
  samples: () => ipcRenderer.invoke('image:samples'),
  sample: (sample) => ipcRenderer.invoke('image:sample', sample),
  analyze: (qualities) => ipcRenderer.invoke('image:analyze', qualities),
  practiceList: () => ipcRenderer.invoke('practice:list'),
  practiceSample: (id) => ipcRenderer.invoke('practice:sample', id),
  contrast: () => ipcRenderer.invoke('image:contrast'),
  studio: () => ipcRenderer.invoke('image:studio'),
  courseTool: (tool, settings) => ipcRenderer.invoke('image:courseTool', tool, JSON.stringify(settings)),
  reference: (useSampleOriginal) => ipcRenderer.invoke('image:reference', useSampleOriginal),
  rawMetadata: () => ipcRenderer.invoke('image:metadataRaw'),
  saveComparison: (bytes) => ipcRenderer.invoke('image:saveComparison', bytes),
});
