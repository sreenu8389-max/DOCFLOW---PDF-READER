(function initDocFlowAndroidBridge() {
  if (typeof window === 'undefined') return;
  var bridge = window.__docflowAndroid;
  if (!bridge || window.docflowNative) return;

  var nextCallbackSeq = 1;
  var pendingCallbacks = Object.create(null);
  var openPdfListeners = [];

  window.__docflowAndroidResolve = function (cbId, result) {
    var resolver = pendingCallbacks[cbId];
    if (!resolver) return;
    delete pendingCallbacks[cbId];
    try {
      resolver(result);
    } catch (_) {
      // ignore callback errors
    }
  };

  function callAsync(invoke) {
    return new Promise(function (resolve) {
      var cbId = 'cb_' + nextCallbackSeq++;
      pendingCallbacks[cbId] = resolve;
      try {
        invoke(cbId);
      } catch (err) {
        delete pendingCallbacks[cbId];
        resolve(null);
      }
    });
  }

  function bytesToBase64Slice(slice) {
    var bin = '';
    var chunkLen = 0x8000;
    for (var i = 0; i < slice.length; i += chunkLen) {
      var sub = slice.subarray(i, Math.min(i + chunkLen, slice.length));
      bin += String.fromCharCode.apply(null, sub);
    }
    return btoa(bin);
  }

  function uploadBytes(bytes) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0);
    var uploadId = bridge.beginWrite();
    var CHUNK_SIZE = 192 * 1024;
    for (var offset = 0; offset < arr.length; offset += CHUNK_SIZE) {
      var slice = arr.subarray(offset, Math.min(offset + CHUNK_SIZE, arr.length));
      var ok = bridge.appendWriteChunk(uploadId, bytesToBase64Slice(slice));
      if (!ok) {
        bridge.cancelWrite(uploadId);
        throw new Error('Failed to buffer PDF bytes on Android.');
      }
    }
    return uploadId;
  }

  function fetchStagedPdf(meta) {
    if (!meta || !meta.token) return Promise.resolve(null);
    return fetch('/__docflow_native__/pdf/' + encodeURIComponent(meta.token), { cache: 'no-store' })
      .then(function (resp) {
        if (!resp.ok) throw new Error('Failed to load PDF stream.');
        return resp.arrayBuffer();
      })
      .then(function (buf) {
        return {
          fileName: meta.fileName || 'Document.pdf',
          filePath: meta.filePath || '',
          bytes: new Uint8Array(buf),
        };
      })
      .catch(function () {
        return null;
      });
  }

  window.__docflowOnAndroidOpenPdf = function (meta) {
    fetchStagedPdf(meta).then(function (payload) {
      if (!payload) return;
      for (var i = 0; i < openPdfListeners.length; i++) {
        try {
          openPdfListeners[i](payload);
        } catch (_) {
          // ignore listener errors
        }
      }
    });
  };

  window.docflowNative = {
    isNativeDesktop: true,
    platform: 'android',
    appVersion: (function () {
      try {
        return String(bridge.getAppVersion() || '1.2.7');
      } catch (_) {
        return '1.2.7';
      }
    })(),

    getPendingPdfs: function () {
      try {
        var raw = bridge.consumePendingPdfsJson();
        var list = JSON.parse(raw || '[]');
        if (!Array.isArray(list) || list.length === 0) return Promise.resolve([]);
        return Promise.all(list.map(fetchStagedPdf)).then(function (items) {
          return items.filter(Boolean);
        });
      } catch (_) {
        return Promise.resolve([]);
      }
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
      return callAsync(function (cbId) {
        bridge.pickPdfFiles(cbId);
      }).then(function (list) {
        if (!Array.isArray(list) || list.length === 0) return [];
        return Promise.all(list.map(fetchStagedPdf)).then(function (items) {
          return items.filter(Boolean);
        });
      });
    },

    savePdfDirect: function (filePath, bytes) {
      try {
        var uploadId = uploadBytes(bytes);
        return callAsync(function (cbId) {
          bridge.commitSaveDirect(cbId, uploadId, String(filePath || ''));
        }).then(function (res) {
          return res || { saved: false, error: 'Direct save failed.' };
        });
      } catch (err) {
        return Promise.resolve({ saved: false, error: err && err.message ? err.message : 'Save failed.' });
      }
    },

    savePdfAs: function (suggestedFileName, bytes) {
      try {
        var uploadId = uploadBytes(bytes);
        return callAsync(function (cbId) {
          bridge.commitSaveAs(cbId, uploadId, String(suggestedFileName || 'document.pdf'));
        }).then(function (res) {
          return res || { saved: false };
        });
      } catch (_) {
        return Promise.resolve({ saved: false });
      }
    },

    openExternal: function (url) {
      try {
        return Promise.resolve(Boolean(bridge.openExternal(String(url || ''))));
      } catch (_) {
        return Promise.resolve(false);
      }
    },

    shareText: function (title, text) {
      try {
        if (typeof bridge.shareText === 'function') {
          return Promise.resolve(Boolean(bridge.shareText(String(title || ''), String(text || ''))));
        }
        return Promise.resolve(false);
      } catch (_) {
        return Promise.resolve(false);
      }
    },

    sharePdf: function (fileName, bytes) {
      try {
        if (typeof bridge.commitSharePdf !== 'function') {
          return Promise.resolve({ shared: false, error: 'Update app to enable PDF sharing.' });
        }
        var uploadId = uploadBytes(bytes);
        return callAsync(function (cbId) {
          bridge.commitSharePdf(cbId, uploadId, String(fileName || 'Document.pdf'));
        }).then(function (res) {
          return res || { shared: false, error: 'Share cancelled.' };
        });
      } catch (err) {
        return Promise.resolve({
          shared: false,
          error: err && err.message ? err.message : 'Unable to share PDF.',
        });
      }
    },

    printHtml: function (html) {
      return callAsync(function (cbId) {
        bridge.printHtml(cbId, String(html || ''), '123PDFWORLD PDF Document');
      }).then(function (ok) {
        return Boolean(ok);
      });
    },

    printPdf: function (payload) {
      if (payload && payload.pdfBytes && payload.pdfBytes.length > 0) {
        try {
          var uploadId = uploadBytes(payload.pdfBytes);
          return callAsync(function (cbId) {
            bridge.commitPrintPdf(cbId, uploadId, String(payload.title || '123PDFWORLD PDF Document'));
          }).then(function (ok) {
            return Boolean(ok);
          });
        } catch (_) {
          // fall back to HTML print
        }
      }
      return callAsync(function (cbId) {
        bridge.printHtml(cbId, String((payload && payload.html) || ''), String((payload && payload.title) || '123PDFWORLD PDF Document'));
      }).then(function (ok) {
        return Boolean(ok);
      });
    },

    speakText: function (payload) {
      var text = String((payload && payload.text) || '');
      var lang = String((payload && payload.lang) || 'en-IN');
      var rate = Number((payload && payload.rate) || 1.0);
      var pitch = Number((payload && payload.pitch) || 1.0);
      return new Promise(function (resolve) {
        var settled = false;
        var cbId = 'cb_' + nextCallbackSeq++;
        var timeoutMs = Math.max(15000, Math.min(60000, Math.round((text.length * 165) / Math.max(0.5, rate))));
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          delete pendingCallbacks[cbId];
          try {
            bridge.stopSpeak();
          } catch (_) {
            // ignore
          }
          resolve({ ok: true, timedOut: true });
        }, timeoutMs);

        pendingCallbacks[cbId] = function (res) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(res || { ok: false, error: 'NO_OS_VOICE' });
        };

        try {
          if (typeof bridge.speakTextWithPitch === 'function') {
            bridge.speakTextWithPitch(cbId, text, lang, rate, pitch);
          } else {
            bridge.speakText(cbId, text, lang, rate);
          }
        } catch (_) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            delete pendingCallbacks[cbId];
            resolve({ ok: false, error: 'NO_OS_VOICE' });
          }
        }
      });
    },

    stopSpeak: function () {
      try {
        bridge.stopSpeak();
      } catch (_) {
        // ignore
      }
      return Promise.resolve();
    },

    listTtsLanguages: function () {
      try {
        if (typeof bridge.listTtsLanguages === 'function') {
          var raw = bridge.listTtsLanguages();
          return Promise.resolve(raw ? JSON.parse(raw) : { languages: [], engine: '' });
        }
      } catch (_) {
        // ignore
      }
      return Promise.resolve({ languages: [], engine: '' });
    },

    openTtsSettings: function () {
      try {
        if (typeof bridge.openTtsSettings === 'function') {
          return Promise.resolve(Boolean(bridge.openTtsSettings()));
        }
      } catch (_) {
        // ignore
      }
      return Promise.resolve(false);
    },

    setKeepScreenOn: function (enabled) {
      try {
        if (typeof bridge.setKeepScreenOn === 'function') {
          bridge.setKeepScreenOn(Boolean(enabled));
        }
      } catch (_) {
        // ignore
      }
    },

    usbTokens: {
      listCertificates: function () {
        return callAsync(function (cbId) {
          bridge.listAndroidCertificates(cbId);
        }).then(function (res) {
          return res || { ok: true, certificates: [], usbReaders: [] };
        });
      },
      signAttrs: function () {
        return callAsync(function (cbId) {
          bridge.signAndroidCertAttrs(cbId);
        }).then(function (res) {
          return res || { ok: false, error: 'Import your .p12/.pfx file to sign offline on Android.' };
        });
      },
    },
  };
})();
