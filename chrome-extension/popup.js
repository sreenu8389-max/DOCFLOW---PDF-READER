const STUDIO_ORIGIN = 'https://123pdfworld.com';

function openTab(url) {
  chrome.tabs.create({ url });
  window.close();
}

document.querySelectorAll('[data-url]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const url = btn.getAttribute('data-url');
    if (url) openTab(url);
  });
});

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const activeUrl = tabs && tabs[0] && tabs[0].url ? tabs[0].url : '';
  if (/^https?:\/\/.+\.pdf([?#].*)?$/i.test(activeUrl)) {
    const cta = document.getElementById('open-current-pdf');
    if (cta) {
      cta.classList.remove('hidden');
      cta.addEventListener('click', () => {
        openTab(`${STUDIO_ORIGIN}/?importUrl=${encodeURIComponent(activeUrl)}`);
      });
    }
  }
});
