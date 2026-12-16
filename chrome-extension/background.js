const MENU_OPEN_PDF_LINK = 'open-pdf-link-offline-reader';
const MENU_OPEN_PAGE_PDF = 'open-current-pdf-offline-reader';

function isSupportedPdfUrl(url) {
  return typeof url === 'string' && /^(https?|file):\/\//i.test(url);
}

function buildStandaloneReaderUrl(sourceUrl) {
  const base = chrome.runtime.getURL('reader/index.html');
  if (isSupportedPdfUrl(sourceUrl)) {
    return `${base}?sourceUrl=${encodeURIComponent(sourceUrl)}`;
  }
  return base;
}

function openStandaloneReader(sourceUrl) {
  chrome.tabs.create({ url: buildStandaloneReaderUrl(sourceUrl) });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_OPEN_PDF_LINK,
      title: 'Open PDF in 123PDFWORLD Offline Reader',
      contexts: ['link'],
      targetUrlPatterns: [
        '*://*/*.pdf',
        '*://*/*.pdf?*',
        '*://*/*.PDF',
        '*://*/*.PDF?*',
      ],
    });

    chrome.contextMenus.create({
      id: MENU_OPEN_PAGE_PDF,
      title: 'Open this PDF in 123PDFWORLD Offline Reader',
      contexts: ['page'],
      documentUrlPatterns: [
        '*://*/*.pdf',
        '*://*/*.pdf?*',
        '*://*/*.PDF',
        '*://*/*.PDF?*',
        'file:///*.pdf',
        'file:///*.PDF',
      ],
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_OPEN_PDF_LINK && info.linkUrl) {
    openStandaloneReader(info.linkUrl);
    return;
  }
  if (info.menuItemId === MENU_OPEN_PAGE_PDF) {
    const pageUrl = info.pageUrl || (tab && tab.url) || '';
    openStandaloneReader(pageUrl);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') return;
  if (message.type === 'DOCFLOW_LAUNCH_READER') {
    openStandaloneReader(message.sourceUrl || '');
    sendResponse({ ok: true });
  }
});
