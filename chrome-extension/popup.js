const DB_NAME = 'docflow_chrome_ext_staging';
const STORE_NAME = 'pending_pdfs';
const STUDIO_ORIGIN = 'https://123pdfworld.com';

function getReaderUrl(query) {
  const base = chrome.runtime.getURL('reader/index.html');
  return query ? `${base}?${query}` : base;
}

function openTab(url) {
  chrome.tabs.create({ url });
  window.close();
}

function setStatus(text) {
  const el = document.getElementById('status-msg');
  if (!el) return;
  if (!text) {
    el.classList.add('hidden');
    el.textContent = '';
    return;
  }
  el.textContent = text;
  el.classList.remove('hidden');
}

function openStagingDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB unavailable'));
  });
}

async function stageFilesAndLaunchReader(fileList) {
  const files = Array.from(fileList || []).filter(
    (f) => f && (/\.pdf$/i.test(f.name) || f.type === 'application/pdf'),
  );
  if (files.length === 0) {
    setStatus('Please select or drop a valid .pdf file.');
    return;
  }

  setStatus(`Opening ${files.length === 1 ? files[0].name : `${files.length} PDFs`} offline...`);

  try {
    const db = await openStagingDb();
    const buffers = await Promise.all(
      files.map(async (f, idx) => ({
        id: `${Date.now()}-${idx}`,
        fileName: f.name || 'Document.pdf',
        buffer: await f.arrayBuffer(),
      })),
    );

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of buffers) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to stage PDF'));
    });

    openTab(getReaderUrl('staged=1'));
  } catch {
    setStatus('Could not stage local PDF. Launch Reader and open the file there.');
  }
}

const launchBtn = document.getElementById('launch-reader');
if (launchBtn) {
  launchBtn.addEventListener('click', () => {
    openTab(getReaderUrl(''));
  });
}

const onlineStudioBtn = document.getElementById('open-online-studio');
if (onlineStudioBtn) {
  onlineStudioBtn.addEventListener('click', () => {
    openTab(`${STUDIO_ORIGIN}/`);
  });
}

const fileInput = document.getElementById('local-pdf-input');
if (fileInput) {
  fileInput.addEventListener('change', (e) => {
    const target = e.target;
    if (target && target.files && target.files.length > 0) {
      void stageFilesAndLaunchReader(target.files);
    }
  });
}

const dropzone = document.getElementById('dropzone');
if (dropzone) {
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragging');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragging');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragging');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void stageFilesAndLaunchReader(e.dataTransfer.files);
    }
  });
}

// Detect if the active Chrome tab is currently displaying a PDF
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const activeUrl = tabs && tabs[0] && tabs[0].url ? tabs[0].url : '';
  if (/^(https?|file):\/\/.+\.pdf([?#].*)?$/i.test(activeUrl)) {
    const cta = document.getElementById('open-current-pdf');
    if (cta) {
      cta.classList.remove('hidden');
      cta.addEventListener('click', () => {
        openTab(getReaderUrl(`sourceUrl=${encodeURIComponent(activeUrl)}`));
      });
    }
  }
});
