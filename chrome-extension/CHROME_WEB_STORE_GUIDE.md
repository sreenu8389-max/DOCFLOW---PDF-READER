# 123PDFWORLD Standalone Offline PDF Reader — Chrome Web Store Submission Guide

## 1. Upload Package
- Upload `hosting-bundle/123pdfworld-chrome-extension.zip` directly in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
- `manifest.json` (Manifest V3) is at the ZIP root. All JavaScript, CSS, PDF.js, Tesseract SIMD WASM OCR models (English + all 16 Indian script models covering 22 Indian languages), and eSpeak-NG offline Read Aloud WASM are bundled locally inside `reader/` with zero remote code execution.

## 2. Store Listing Copy
- **Name**: `123PDFWORLD – Standalone Offline PDF Reader`
- **Summary (<= 132 chars)**:
  `Standalone 100% offline PDF reader with 500% zoom, in-place text edit, eSign, 128-bit password lock, offline OCR & Read Aloud.`
- **Category**: `Productivity`
- **Language**: `English`
- **Official URL**: `https://123pdfworld.com/`
- **Homepage URL**: `https://123pdfworld.com/`
- **Support URL / Email**: `ceo@123pdfworld.com`
- **Privacy Policy URL**: `https://123pdfworld.com/privacy`

### Detailed Description
```text
123PDFWORLD Standalone Offline PDF Reader turns Chrome into a fast, private, 100% offline PDF viewer, annotator, signer, and voice reader — with zero cloud uploads required.

KEY OFFLINE FEATURES:
• Crisp HiDPI PDF Viewing: Smooth continuous scrolling and sharp zoom up to 500%.
• Direct Local File Open & Save: Drag-and-drop any .pdf file or pick from your computer, edit directly, and save back locally.
• In-Place Text Editing & Annotations: Edit text directly on the page, highlight, draw, whiteout, add text notes, and stamp documents.
• 100% Offline OCR (English + 22 Indian Languages): Built-in Google Tesseract SIMD LSTM engine runs locally inside Chrome to recognize scanned PDFs and make text searchable/editable without internet.
• 100% Offline Read Aloud Voice: Built-in eSpeak-NG WebAssembly voice synthesizer reads PDFs aloud in English, Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Urdu, Sanskrit, and more.
• 128-bit Password Protection: Encrypt PDFs locally with user/owner passwords and print/copy/edit restrictions compatible with Adobe Reader.
• Visual eSign & .P12/.PFX Certificate Signing: Draw or upload signatures and apply local digital certificate signatures completely offline.
• Quick Right-Click Menu: Right-click any .pdf link or open PDF page in Chrome to launch it straight into 123PDFWORLD Offline Reader.

PRIVACY FIRST:
All PDF rendering, editing, OCR, Read Aloud speech synthesis, password encryption, and signing run 100% locally inside your browser. Your documents are never uploaded to any external server.
```

## 3. Chrome Web Store Privacy & Permissions Justifications
- **Single Purpose Description**:
  `Provides a standalone offline PDF reader and local annotator in Chrome so users can view, edit, OCR, listen to, password-protect, and sign PDF documents without uploading them to a server.`
- **Why `contextMenus` is needed**:
  `Adds a right-click context menu option ("Open PDF in 123PDFWORLD Offline Reader") on PDF links and open PDF pages so users can open them directly in the bundled standalone reader tab.`
- **Why `activeTab` is needed**:
  `Reads the URL of the currently active tab only when the user clicks the extension toolbar icon, in order to show a one-click "Open Current Tab PDF in Offline Reader" button if the active tab is a PDF.`
- **Why `storage` is needed**:
  `Stores local reader preferences and extension state on the user's device.`
- **Are you using remote code?**: `No, I am not using remote code.` (All JS and WASM files are bundled inside the extension package under strict MV3 CSP `script-src 'self' 'wasm-unsafe-eval'; object-src 'self'`.)
- **Data usage / Collection**: `This extension does not collect, transmit, or sell any user data.`

## 4. Store Graphic Assets
Upload the 24-bit PNG store assets from `store-assets/` (also downloadable via `hosting-bundle/123pdfworld-store-assets.zip`):
- Store Icon (128x128): `store-icon-128x128.png`
- Screenshots (1280x800): `screenshot-1-workspace-1280x800.png`, `screenshot-2-editor-esign-1280x800.png`, `screenshot-3-organize-compress-1280x800.png`
- Small Promo Tile (440x280): `small-promo-tile-440x280.png`
- Marquee Promo Tile (1400x560): `marquee-promo-tile-1400x560.png`
