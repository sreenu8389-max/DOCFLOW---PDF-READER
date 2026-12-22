/*
 * 123PDFWORLD Standalone Chrome Extension Reader Bridge (MV3)
 * Loaded synchronously in reader/index.html before the React bundle.
 * Provides window.docflowNative so the Reader runs 100% standalone & offline
 * inside chrome-extension://<id>/reader/index.html with zero remote code.
 */
(function initDocFlowChromeExtensionBridge() {
  if (typeof window === 'undefined') return;
  // Apply saved theme synchronously (replaces web index.html inline script for strict MV3 CSP)
  try {
    var pref = localStorage.getItem('docflow-theme-preference') || 'light';
    var isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    if (root) {
      if (isDark) {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', '#0b1120');
      } else {
        root.classList.remove('dark');
        root.style.colorScheme = 'light';
      }
    }
  } catch (_) {
    // ignore storage errors
  }
  if (window.docflowNative) return;

  var DB_NAME = 'docflow_chrome_ext_staging';
  var STORE_NAME = 'pending_pdfs';
  var STUDIO_ORIGIN = 'https://123pdfworld.com';
  var openPdfListeners = [];
  var fileHandlesByKey = Object.create(null);
  var handleSeq = 1;

  function getAppVersion() {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) {
        return String(chrome.runtime.getManifest().version || '2.0.2');
      }
    } catch (_) {
      // ignore
    }
    return '2.0.2';
  }

  function openStagingDb() {
    return new Promise(function (resolve, reject) {
      try {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = function () {
          resolve(req.result);
        };
        req.onerror = function () {
          reject(req.error || new Error('IndexedDB unavailable'));
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  function consumeStagedIndexedDbPdfs() {
    return openStagingDb()
      .then(function (db) {
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(STORE_NAME, 'readwrite');
            var store = tx.objectStore(STORE_NAME);
            var getAllReq = store.getAll();
            getAllReq.onsuccess = function () {
              var rows = Array.isArray(getAllReq.result) ? getAllReq.result : [];
              try {
                store.clear();
              } catch (_) {
                // ignore
              }
              var payloads = [];
              for (var i = 0; i < rows.length; i++) {
                var row = rows[i];
                if (!row || !row.buffer) continue;
                var u8 =
                  row.buffer instanceof Uint8Array
                    ? row.buffer
                    : new Uint8Array(row.buffer);
                if (u8.byteLength > 0) {
                  payloads.push({
                    fileName: String(row.fileName || 'Document.pdf'),
                    filePath: '',
                    bytes: u8,
                  });
                }
              }
              resolve(payloads);
            };
            getAllReq.onerror = function () {
              resolve([]);
            };
          } catch (_) {
            resolve([]);
          }
        });
      })
      .catch(function () {
        return [];
      });
  }

  function extractFileNameFromUrl(rawUrl) {
    try {
      var parsed = new URL(rawUrl);
      var seg = (parsed.pathname || '').split('/').filter(Boolean).pop() || 'Document.pdf';
      var decoded = decodeURIComponent(seg);
      return /\.pdf$/i.test(decoded) ? decoded : decoded + '.pdf';
    } catch (_) {
      return 'Document.pdf';
    }
  }

  function showCorsFallbackBanner(sourceUrl) {
    try {
      var existing = document.getElementById('docflow-ext-cors-banner');
      if (existing) existing.remove();

      var bar = document.createElement('div');
      bar.id = 'docflow-ext-cors-banner';
      bar.setAttribute(
        'style',
        'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99999;' +
          'max-width:560px;width:calc(100% - 32px);background:#0f172a;color:#f8fafc;' +
          'border:1px solid #334155;border-radius:14px;padding:14px 16px;' +
          'box-shadow:0 18px 40px rgba(15,23,42,0.35);font-family:system-ui,-apple-system,sans-serif;' +
          'display:flex;flex-direction:column;gap:10px;',
      );

      var title = document.createElement('div');
      title.setAttribute('style', 'font-size:13px;font-weight:700;color:#ffffff;');
      title.textContent = 'Website blocked direct offline PDF fetch';
      bar.appendChild(title);

      var desc = document.createElement('div');
      desc.setAttribute('style', 'font-size:12px;line-height:1.45;color:#cbd5e1;');
      desc.textContent =
        'This server restricts cross-origin downloads. Save the PDF to your computer and drop it here to read 100% offline, or import it via 123PDFWORLD Online Studio.';
      bar.appendChild(desc);

      var actions = document.createElement('div');
      actions.setAttribute('style', 'display:flex;flex-wrap:wrap;gap:8px;');

      if (/^https?:\/\//i.test(sourceUrl)) {
        var onlineBtn = document.createElement('button');
        onlineBtn.type = 'button';
        onlineBtn.setAttribute(
          'style',
          'border:none;border-radius:8px;padding:7px 12px;background:#2563eb;color:#ffffff;' +
            'font-size:12px;font-weight:600;cursor:pointer;',
        );
        onlineBtn.textContent = 'Import in 123pdfworld.com';
        onlineBtn.addEventListener('click', function () {
          openExternalUrl(STUDIO_ORIGIN + '/?importUrl=' + encodeURIComponent(sourceUrl));
          bar.remove();
        });
        actions.appendChild(onlineBtn);
      }

      var dismissBtn = document.createElement('button');
      dismissBtn.type = 'button';
      dismissBtn.setAttribute(
        'style',
        'border:1px solid #475569;border-radius:8px;padding:7px 12px;background:transparent;' +
          'color:#e2e8f0;font-size:12px;font-weight:600;cursor:pointer;',
      );
      dismissBtn.textContent = 'Dismiss';
      dismissBtn.addEventListener('click', function () {
        bar.remove();
      });
      actions.appendChild(dismissBtn);

      bar.appendChild(actions);
      document.body.appendChild(bar);
    } catch (_) {
      // ignore banner errors
    }
  }

  function fetchPdfFromSourceUrl(sourceUrl) {
    if (!sourceUrl || typeof sourceUrl !== 'string') return Promise.resolve(null);
    if (!/^(https?|file):\/\//i.test(sourceUrl)) return Promise.resolve(null);

    return fetch(sourceUrl, { cache: 'no-store' })
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.arrayBuffer();
      })
      .then(function (buf) {
        var u8 = new Uint8Array(buf);
        if (u8.byteLength < 8) throw new Error('Empty PDF response');
        // Verify %PDF header within first 1024 bytes
        var foundHeader = false;
        var limit = Math.min(1024, u8.byteLength - 4);
        for (var i = 0; i <= limit; i++) {
          if (
            u8[i] === 0x25 &&
            u8[i + 1] === 0x50 &&
            u8[i + 2] === 0x44 &&
            u8[i + 3] === 0x46
          ) {
            foundHeader = true;
            break;
          }
        }
        if (!foundHeader) throw new Error('Response is not a PDF document');
        return {
          fileName: extractFileNameFromUrl(sourceUrl),
          filePath: '',
          bytes: u8,
        };
      })
      .catch(function () {
        showCorsFallbackBanner(sourceUrl);
        return null;
      });
  }

  function dispatchOpenPayloads(payloads) {
    if (!Array.isArray(payloads) || payloads.length === 0) return;
    for (var p = 0; p < payloads.length; p++) {
      var payload = payloads[p];
      if (!payload) continue;
      for (var i = 0; i < openPdfListeners.length; i++) {
        try {
          openPdfListeners[i](payload);
        } catch (_) {
          // ignore listener errors
        }
      }
    }
  }

  function openExternalUrl(url) {
    var safeUrl = String(url || '').trim();
    if (!/^https?:\/\//i.test(safeUrl)) return Promise.resolve(false);
    try {
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
        chrome.tabs.create({ url: safeUrl });
        return Promise.resolve(true);
      }
    } catch (_) {
      // fall back to anchor navigation
    }
    try {
      var a = document.createElement('a');
      a.href = safeUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        a.remove();
      }, 100);
      return Promise.resolve(true);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function pickViaInputElement() {
    return new Promise(function (resolve) {
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = '.pdf,application/pdf';
      input.multiple = true;
      input.style.display = 'none';
      var settled = false;
      function finish(items) {
        if (settled) return;
        settled = true;
        input.remove();
        resolve(items);
      }
      input.addEventListener('change', function () {
        var files = input.files ? Array.prototype.slice.call(input.files) : [];
        if (files.length === 0) {
          finish([]);
          return;
        }
        Promise.all(
          files.map(function (file) {
            return file.arrayBuffer().then(function (buf) {
              return {
                fileName: file.name || 'Document.pdf',
                filePath: '',
                bytes: new Uint8Array(buf),
              };
            });
          }),
        )
          .then(finish)
          .catch(function () {
            finish([]);
          });
      });
      input.addEventListener('cancel', function () {
        finish([]);
      });
      document.body.appendChild(input);
      input.click();
    });
  }

  function triggerBlobDownload(bytes, filename) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    var copy = new Uint8Array(arr.byteLength);
    copy.set(arr);
    var blob = new Blob([copy.buffer], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'document.pdf';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 3000);
  }

  function printPdfBytesOrHtml(payload) {
    if (payload && payload.pdfBytes && payload.pdfBytes.length > 0) {
      try {
        var arr =
          payload.pdfBytes instanceof Uint8Array
            ? payload.pdfBytes
            : new Uint8Array(payload.pdfBytes);
        var copy = new Uint8Array(arr.byteLength);
        copy.set(arr);
        var blob = new Blob([copy.buffer], { type: 'application/pdf' });
        var blobUrl = URL.createObjectURL(blob);
        var iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '1px';
        iframe.style.height = '1px';
        iframe.style.opacity = '0';
        iframe.style.border = '0';
        iframe.src = blobUrl;
        iframe.onload = function () {
          setTimeout(function () {
            try {
              iframe.contentWindow.focus();
              iframe.contentWindow.print();
            } catch (_) {
              window.print();
            }
            setTimeout(function () {
              iframe.remove();
              URL.revokeObjectURL(blobUrl);
            }, 60000);
          }, 350);
        };
        document.body.appendChild(iframe);
        return Promise.resolve(true);
      } catch (_) {
        // fall back to HTML print
      }
    }
    try {
      window.print();
      return Promise.resolve(true);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  // Listen for messages from background.js or popup.js when the Reader tab is already open
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(function (msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'DOCFLOW_OPEN_PDF_URL' && msg.url) {
          fetchPdfFromSourceUrl(msg.url).then(function (payload) {
            if (payload) dispatchOpenPayloads([payload]);
          });
        } else if (msg.type === 'DOCFLOW_OPEN_STAGED_IDB') {
          consumeStagedIndexedDbPdfs().then(dispatchOpenPayloads);
        }
      });
    }
  } catch (_) {
    // ignore listener errors
  }

  window.docflowNative = {
    isNativeDesktop: true,
    platform: 'chrome-extension',
    appVersion: getAppVersion(),

    getPendingPdfs: function () {
      var tasks = [consumeStagedIndexedDbPdfs()];
      try {
        var params = new URLSearchParams(window.location.search || '');
        var sourceUrl = params.get('sourceUrl');
        if (sourceUrl) {
          tasks.push(
            fetchPdfFromSourceUrl(sourceUrl).then(function (item) {
              return item ? [item] : [];
            }),
          );
          try {
            params.delete('sourceUrl');
            params.delete('staged');
            var cleanSearch = params.toString();
            var nextUrl =
              window.location.pathname + (cleanSearch ? '?' + cleanSearch : '') + window.location.hash;
            window.history.replaceState({}, '', nextUrl);
          } catch (_) {
            // ignore history errors
          }
        }
      } catch (_) {
        // ignore URL parsing errors
      }

      return Promise.all(tasks).then(function (groups) {
        var flat = [];
        for (var i = 0; i < groups.length; i++) {
          if (Array.isArray(groups[i])) {
            for (var j = 0; j < groups[i].length; j++) {
              flat.push(groups[i][j]);
            }
          }
        }
        return flat;
      });
    },

    onOpenPdf: function (callback) {
      if (typeof callback !== 'function') return function () {};
      openPdfListeners.push(callback);
      return function () {
        openPdfListeners = openPdfListeners.filter(function (fn) {
          return fn !== callback;
        });
      };
    },

    pickPdfFiles: function () {
      if (typeof window.showOpenFilePicker === 'function') {
        return window
          .showOpenFilePicker({
            multiple: true,
            types: [
              {
                description: 'PDF Documents',
                accept: { 'application/pdf': ['.pdf'] },
              },
            ],
          })
          .then(function (handles) {
            return Promise.all(
              handles.map(function (handle) {
                return handle.getFile().then(function (file) {
                  return file.arrayBuffer().then(function (buf) {
                    var key = 'fs-handle:' + handleSeq++ + ':' + (file.name || 'document.pdf');
                    fileHandlesByKey[key] = handle;
                    return {
                      fileName: file.name || 'Document.pdf',
                      filePath: key,
                      bytes: new Uint8Array(buf),
                    };
                  });
                });
              }),
            );
          })
          .catch(function (err) {
            if (err && err.name === 'AbortError') return [];
            return pickViaInputElement();
          });
      }
      return pickViaInputElement();
    },

    savePdfDirect: function (filePath, bytes) {
      var handle = filePath ? fileHandlesByKey[filePath] : null;
      if (!handle || typeof handle.createWritable !== 'function') {
        return Promise.resolve({
          saved: false,
          error: 'Use Save As to save a copy to your computer.',
        });
      }
      var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
      var copy = new Uint8Array(arr.byteLength);
      copy.set(arr);
      return handle
        .createWritable()
        .then(function (writable) {
          return writable.write(copy.buffer).then(function () {
            return writable.close();
          });
        })
        .then(function () {
          return { saved: true, filePath: filePath };
        })
        .catch(function (err) {
          return {
            saved: false,
            error: err && err.message ? err.message : 'Direct save failed.',
          };
        });
    },

    savePdfAs: function (suggestedFileName, bytes) {
      var safeName = String(suggestedFileName || 'document.pdf');
      if (!/\.pdf$/i.test(safeName)) safeName += '.pdf';
      var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
      var copy = new Uint8Array(arr.byteLength);
      copy.set(arr);

      if (typeof window.showSaveFilePicker === 'function') {
        return window
          .showSaveFilePicker({
            suggestedName: safeName,
            types: [
              {
                description: 'PDF Document',
                accept: { 'application/pdf': ['.pdf'] },
              },
            ],
          })
          .then(function (handle) {
            return handle.createWritable().then(function (writable) {
              return writable.write(copy.buffer).then(function () {
                return writable.close().then(function () {
                  var key = 'fs-handle:' + handleSeq++ + ':' + safeName;
                  fileHandlesByKey[key] = handle;
                  return { saved: true, filePath: key };
                });
              });
            });
          })
          .catch(function (err) {
            if (err && err.name === 'AbortError') {
              return { saved: false };
            }
            triggerBlobDownload(copy, safeName);
            return { saved: true };
          });
      }

      triggerBlobDownload(copy, safeName);
      return Promise.resolve({ saved: true });
    },

    openExternal: openExternalUrl,

    printHtml: function (html) {
      return printPdfBytesOrHtml({ html: html });
    },

    printPdf: function (payload) {
      return printPdfBytesOrHtml(payload);
    },

    usbTokens: {
      listCertificates: function () {
        return Promise.resolve({ ok: true, certificates: [], usbReaders: [] });
      },
      signAttrs: function () {
        return Promise.resolve({
          ok: false,
          error: 'Import a .p12/.pfx digital certificate file to sign offline in Chrome.',
        });
      },
    },
  };
})();
