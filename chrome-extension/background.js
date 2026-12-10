const STUDIO_ORIGIN = 'https://123pdfworld.com';
const MENU_OPEN_PDF_LINK = 'open-pdf-link-123pdfworld';
const MENU_OPEN_PAGE_PDF = 'open-current-pdf-123pdfworld';

function isHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function buildImportTarget(url) {
  if (isHttpUrl(url)) {
    return `${STUDIO_ORIGIN}/?importUrl=${encodeURIComponent(url)}`;
  }
  return `${STUDIO_ORIGIN}/`;
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_OPEN_PDF_LINK,
      title: 'Open / Edit PDF in 123PDFWORLD',
      contexts: ['link'],
      targetUrlPatterns: ['*://*/*.pdf', '*://*/*.pdf?*', '*://*/*.PDF', '*://*/*.PDF?*'],
    });

    chrome.contextMenus.create({
      id: MENU_OPEN_PAGE_PDF,
      title: 'Open / Edit this PDF in 123PDFWORLD',
      contexts: ['page'],
      documentUrlPatterns: ['*://*/*.pdf', '*://*/*.pdf?*', '*://*/*.PDF', '*://*/*.PDF?*'],
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_OPEN_PDF_LINK && info.linkUrl) {
    chrome.tabs.create({ url: buildImportTarget(info.linkUrl) });
    return;
  }
  if (info.menuItemId === MENU_OPEN_PAGE_PDF) {
    const pageUrl = info.pageUrl || (tab && tab.url) || '';
    chrome.tabs.create({ url: buildImportTarget(pageUrl) });
  }
});
