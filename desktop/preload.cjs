const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('imageSpatter', {
  open: () => ipcRenderer.invoke('image:open'),
  sample: (sample) => ipcRenderer.invoke('image:sample', sample),
  analyze: (qualities) => ipcRenderer.invoke('image:analyze', qualities),
  studio: () => ipcRenderer.invoke('image:studio'),
  reference: () => ipcRenderer.invoke('image:reference'),
  rawMetadata: () => ipcRenderer.invoke('image:metadataRaw'),
  saveComparison: (bytes) => ipcRenderer.invoke('image:saveComparison', bytes),
});
