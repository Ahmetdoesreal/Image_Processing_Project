const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('imageSpatter', {
  open: () => ipcRenderer.invoke('image:open'),
  samples: () => ipcRenderer.invoke('image:samples'),
  sample: (sample) => ipcRenderer.invoke('image:sample', sample),
  analyze: (qualities) => ipcRenderer.invoke('image:analyze', qualities),
  studio: () => ipcRenderer.invoke('image:studio'),
  reference: (useSampleOriginal) => ipcRenderer.invoke('image:reference', useSampleOriginal),
  rawMetadata: () => ipcRenderer.invoke('image:metadataRaw'),
  saveComparison: (bytes) => ipcRenderer.invoke('image:saveComparison', bytes),
});
