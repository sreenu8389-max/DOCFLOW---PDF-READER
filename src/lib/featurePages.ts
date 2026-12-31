import type { WorkspaceSection } from '../types/docflow';

export type FeatureToolId =
  | 'page-numbers'
  | 'watermark'
  | 'crop'
  | 'protect'
  | 'unlock'
  | 'repair'
  | 'pdfa'
  | 'markdown'
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'ppt-to-pdf'
  | 'html-to-pdf'
  | 'forms'
  | 'omr-generator'
  | 'compare'
  | 'redact'
  | 'print-ready'
  | 'batch-process';

export type FeatureCategory =
  | 'PDF Tools & Forms'
  | 'Edit, Read & Sign'
  | 'Organize & Optimize'
  | 'OCR & Format Conversion'
  | 'Scan to PDF';

export interface FeatureFaqItem {
  question: string;
  answer: string;
}

export interface FeaturePageDef {
  slug: string;
  path: string; // e.g. '/tools/pdf-form'
  name: string;
  shortLabel: string;
  category: FeatureCategory;
  section: WorkspaceSection;
  toolId?: FeatureToolId;
  title: string; // 30-60 chars ideal
  description: string; // 120-160 chars ideal
  h1: string;
  intro: string;
  highlights: string[];
  howToSteps: string[];
  faqs: FeatureFaqItem[];
  relatedSlugs: string[];
  priority: string;
}

export const SITE_ORIGIN = 'https://123pdfworld.com';

export const FEATURE_PAGES: FeaturePageDef[] = [
  // --- PDF Tools Suite (16 dedicated pages) ---
  {
    slug: 'pdf-form',
    path: '/tools/pdf-form',
    name: 'Fillable PDF Form Creator',
    shortLabel: 'PDF Forms & Timed Tests',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'forms',
    title: 'Free Fillable PDF Form Creator & Timed Test Maker | 123PDFWORLD',
    description:
      'Create interactive fillable PDF forms with text boxes, dropdowns, OMR grids, Indic scripts, and countdown timers free in your browser with zero uploads.',
    h1: 'Free Online Fillable PDF Form Creator, OMR Grid & Timed Exam Designer',
    intro:
      'Turn any PDF, Word (.docx), or Excel (.xlsx/.csv) file into a clean, interactive AcroForm fillable PDF directly inside your browser. Place text boxes, multiline word-limited answer boxes, dropdowns, checkboxes, date pickers, signature fields, and OMR bubble grids with full Telugu, Hindi, Tamil, and Unicode font support.',
    highlights: [
      'Direct visual placement of text fields, checkboxes, dropdown menus, date fields, and signature blocks.',
      'Built-in Timed Exam & Test Mode with Start/Continue button gate, countdown timer, copy-paste blocking, and selective non-core field locking.',
      'Full Indic language support (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and more) with embedded Unicode fonts so typed words render cleanly.',
      'Start from an existing PDF or upload Word (.docx) / Excel (.xlsx) to edit layout first and convert into a fillable PDF in one click.',
    ],
    howToSteps: [
      'Upload a PDF, Word, or Excel file from your device or choose an existing document from your 123PDFWORLD Library.',
      'Select field tools (Text, Multiline, Dropdown, OMR Grid, Checkbox, Signature) and click or drag directly on the page.',
      'Optionally configure word limits, paste blocking, Indic font embedding, or a timed test Start button.',
      'Click Generate Fillable PDF to download an ISO-standard interactive PDF instantly—100% locally with zero server uploads.',
    ],
    faqs: [
      {
        question: 'Can I create Telugu, Hindi, or other Indian language fillable PDF forms?',
        answer:
          'Yes. 123PDFWORLD supports Unicode and Indic fonts inside fillable PDF forms so candidates and users can type regional scripts clearly without broken dots or boxes.',
      },
      {
        question: 'Does the fillable PDF form creator upload my exam or office form to a server?',
        answer:
          'No. All form design, field embedding, and PDF generation run 100% locally in your browser memory—no files are sent to external servers.',
      },
    ],
    relatedSlugs: ['omr-sheet-generator', 'sign-pdf', 'edit-pdf-text', 'word-to-pdf', 'excel-to-pdf'],
    priority: '0.9',
  },
  {
    slug: 'omr-sheet-generator',
    path: '/tools/omr-sheet-generator',
    name: 'Universal OMR Engine: Digital PDF, Paper Scan & Online Exam',
    shortLabel: 'Universal OMR & Exam',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'omr-generator',
    title: 'Universal OMR Sheet Generator, Paper Scanner & Online Exam Grader | 123PDFWORLD',
    description:
      'Generate fillable OMR PDFs (1–500 Qs), optically scan printed paper OMR photos/PDFs, conduct timed online exams, grade Set A–D keys, and export rank lists & Excel analytics offline.',
    h1: 'Universal OMR & Examination Engine — Digital PDF, Paper Optical Scan & Timed Online Exams',
    intro:
      'Run every examination workflow in one zero-upload offline studio. Generate print-ready and interactively fillable OMR Answer Sheet PDFs (1–500 questions; A–Z, 1–99, 0–99, True/False, or custom options; Set A/B/C/D codes) with 4-corner optical registration marks and optional AES-256-GCM hidden answer keys. Evaluate Mode 1 Digital PDFs, Mode 2 scanned/photographed Paper OMR sheets with visual verification overlays and human review overrides, and Mode 3 Timed Online Browser Exams inside one unified grading, merit rank list, question-wise difficulty analytics, and multi-sheet Excel (.xlsx) engine.',
    highlights: [
      'Mode 1 — Digital Fillable OMR PDFs: Create 1–500 question fillable OMR sheets with Set A/B/C/D codes and hidden AES-256-GCM encrypted answer keys.',
      'Mode 2 — Paper OMR Optical Scanner: Upload scanned PDFs or camera photos (JPG/PNG/WebP) of pen/pencil sheets—auto-aligns via 4 corner registration marks, flags faint/multiple marks, and lets evaluators override with an audit trail.',
      'Mode 3 — Timed Online Exam Mode: Run an interactive browser MCQ/OMR exam with live countdown timer, auto-submit at 00:00, and Answered / Marked for Review / Unanswered palette.',
      'Unified Grading, Multi-Set Keys & Excel Analytics: Manage Set A/B/C/D answer keys, negative & partial marking, competition merit rank lists with percentiles, question-wise difficulty item analysis, and 3-sheet .xlsx + CSV exports.',
    ],
    howToSteps: [
      'Design an OMR sheet (1–500 questions, Set A/B/C/D, A–Z or 1–99 options) and optionally embed a hidden answer key or save keys in the Multi-Set Key Manager.',
      'Conduct the exam digitally (fillable PDF), on printed paper (4-corner marks), or directly in Timed Online Exam Mode.',
      'Drop Digital PDFs and Paper OMR scans/photos into the Bulk Universal Evaluator, review flagged bubbles on optical overlays, and export Merit Rank Lists & Question Analytics to Excel (.xlsx) or CSV.',
    ],
    faqs: [
      {
        question: 'Can 123PDFWORLD scan and grade printed paper OMR sheets filled with pen or pencil?',
        answer:
          'Yes. Print any OMR sheet generated by 123PDFWORLD (with its 4 corner registration squares), scan or photograph the filled sheets as PDF/JPG/PNG, and upload them to the Bulk Evaluator. The local optical engine aligns each page, measures bubble ink darkness, flags multiple or faint marks, and lets you inspect visual overlays and apply human review overrides.',
      },
      {
        question: 'Can I combine Digital PDF, Paper Scan, and Online Exam candidates in one rank list?',
        answer:
          'Yes. All three examination modes feed into the same Universal Evaluation & Analytics pool so you get a single unified Merit Rank List, percentile ranking, class KPIs, question-wise difficulty analysis, and 3-sheet Excel (.xlsx) workbook.',
      },
      {
        question: 'Does the OMR engine support multiple question paper sets (Set A, B, C, D) and negative or partial marking?',
        answer:
          'Yes. Create and clone separate answer keys for Set A, Set B, Set C, and Set D, configure positive, negative, and partial marking rules, and select multiple-marking policies (Invalid, Apply Negative, or Flag for Review).',
      },
      {
        question: 'Can I hide the correct answers inside a fillable OMR PDF for secure offline grading?',
        answer:
          'Yes. You can lock a hidden AES-256-GCM encrypted answer key inside the PDF to either show the score immediately after submission or keep it password-protected for the examiner’s Evaluate button and Bulk Evaluator.',
      },
    ],
    relatedSlugs: ['pdf-form', 'blockchain-pdf-protect', 'print-ready-pdf', 'page-numbers'],
    priority: '0.95',
  },
  {
    slug: 'blockchain-pdf-protect',
    path: '/tools/blockchain-pdf-protect',
    name: 'Blockchain PDF Protection & Tamper Verifier',
    shortLabel: 'Blockchain PDF Seal',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'protect',
    title: 'Blockchain PDF Protection & Offline Tamper Verifier | 123PDFWORLD',
    description:
      'Industry-first offline Blockchain PDF Protection: embed a SHA-256 Merkle Tree + PoW hash-chained ledger seal, verify 1-byte tampering, and password-encrypt locally.',
    h1: 'Industry-First Blockchain PDF Protection, Offline Merkle Seal & Tamper Verifier',
    intro:
      'Protect certificates, legal deeds, audit reports, financial statements, and official contracts with industry-first offline Blockchain PDF Protection. 123PDFWORLD hashes your document into 64 KB chunks, computes a SHA-256 Merkle Root, mines a deterministic proof-of-work hash-chained block, and appends an immutable ledger trailer directly inside the PDF—plus optional 128-bit password encryption—with zero server uploads.',
    highlights: [
      'Industry-first offline SHA-256 Merkle Tree + Proof-of-Work hash-chained ledger embedded directly inside the PDF.',
      'Instant Tamper-Proof Verifier detects even a single altered byte and validates the full hash chain without uploading the PDF.',
      'Export a standalone .bcproof.json cryptographic receipt for external audits, compliance records, and legal verification.',
      'Optionally pair Blockchain Integrity Sealing with 128-bit PDF password encryption and print/copy permission locks.',
    ],
    howToSteps: [
      'Select any PDF in the Protect & Blockchain Seal tool (no file leaves your computer).',
      'Choose Blockchain Integrity Seal (and optional issuer name, note, or 128-bit password protection).',
      'Click Seal & Protect PDF to embed the immutable ledger and download both the sealed PDF and optional .bcproof.json receipt.',
      'Any recipient can drop the sealed PDF into Verify Blockchain Seal to prove authenticity and 1-byte integrity offline.',
    ],
    faqs: [
      {
        question: 'Does Blockchain PDF Protection upload my confidential PDF to a public blockchain or server?',
        answer:
          'No. The SHA-256 Merkle Tree, hash chain, and tamper verification run 100% locally in your browser using WebCrypto so confidential files never leave your device.',
      },
      {
        question: 'Can the Blockchain PDF Verifier detect even a tiny text or number change?',
        answer:
          'Yes. Changing even a single byte anywhere in the sealed PDF invalidates the SHA-256 chunk hashes and Merkle Root, immediately flagging the file as tampered.',
      },
    ],
    relatedSlugs: ['sign-pdf', 'unlock-pdf', 'redact-pdf', 'pdf-to-pdfa'],
    priority: '0.95',
  },
  {
    slug: 'page-numbers',
    path: '/tools/page-numbers',
    name: 'Add Page Numbers to PDF',
    shortLabel: 'Add Page Numbers',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'page-numbers',
    title: 'Add Page Numbers to PDF Free Offline | 123PDFWORLD',
    description:
      'Insert customizable page numbers in PDF headers or footers with starting page rules, margins, and fonts free locally in your browser.',
    h1: 'Add Sequential Page Numbers to Any PDF Document Offline',
    intro:
      'Stamp clean, aligned page numbers across reports, theses, court filings, and training manuals without uploading files. Preview exact header and footer positioning live before generating your numbered PDF.',
    highlights: [
      'Choose top or bottom left, center, or right placement with exact point margin control.',
      'Flexible formats including simple numbers (1), Page 1 of N, 1 / N, and custom starting page numbers.',
      'Skip cover pages or apply numbering only to selected page ranges like 2-25.',
      'Runs 100% privately inside your browser with instant live preview.',
    ],
    howToSteps: [
      'Select a PDF from your computer or open one from your local Library.',
      'Pick the header/footer position, numbering style, font size, color, and starting page.',
      'Check the live preview and click Run Add Page Numbers to save or download.',
    ],
    faqs: [
      {
        question: 'Can I skip numbering on the cover page of my PDF?',
        answer:
          'Yes. Set the Start Page option to 2 (or specify a custom page range) so your title page stays clean while numbering starts on page 2.',
      },
      {
        question: 'Are page numbers crisp vector text in the output PDF?',
        answer:
          'Yes. Page numbers are stamped directly into the PDF page streams at full print-sharp resolution without re-compressing existing pages.',
      },
    ],
    relatedSlugs: ['watermark', 'crop-pdf', 'merge-pdf', 'batch-pdf'],
    priority: '0.8',
  },
  {
    slug: 'watermark',
    path: '/tools/watermark',
    name: 'Add Watermark to PDF',
    shortLabel: 'Add Watermark',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'watermark',
    title: 'Add Text or Logo Watermark to PDF Free | 123PDFWORLD',
    description:
      'Stamp diagonal text or transparent PNG/JPG logo watermarks across PDF pages in any script, single or tiled, 100% locally in your browser.',
    h1: 'Add Custom Text & Logo Watermarks to PDFs Offline',
    intro:
      'Protect drafts, invoices, certificates, and study material with customizable text or brand logo watermarks. Adjust opacity, angle, font size, color, and single or tiled grid coverage with real-time visual preview.',
    highlights: [
      'Supports both Unicode/Indic text watermarks (e.g. CONFIDENTIAL, DRAFT, or regional scripts) and transparent PNG/JPG logos.',
      'Single centered overlay or repeating tiled diagonal grid across every page.',
      'Fine-grained opacity, rotation angle, color, font size, and page range controls.',
      'Processes files 100% offline in your browser—confidential documents never leave your device.',
    ],
    howToSteps: [
      'Upload your PDF or pick one from your Library.',
      'Choose Text or Logo Image watermark mode and adjust angle, opacity, and tiling.',
      'Verify the live preview and click Run Add Watermark to download your protected PDF.',
    ],
    faqs: [
      {
        question: 'Can I watermark PDFs with Telugu, Hindi, or non-Latin text?',
        answer:
          'Yes. 123PDFWORLD renders full Unicode and Indian script watermarks cleanly with zero missing characters.',
      },
      {
        question: 'Can I watermark multiple PDFs at once?',
        answer:
          'Yes. Use the Batch PDF Processor tool to watermark a whole queue of PDFs sequentially and download them in one ZIP file.',
      },
    ],
    relatedSlugs: ['batch-pdf', 'page-numbers', 'redact-pdf', 'sign-pdf'],
    priority: '0.8',
  },
  {
    slug: 'crop-pdf',
    path: '/tools/crop-pdf',
    name: 'Crop PDF Margins',
    shortLabel: 'Crop PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'crop',
    title: 'Crop PDF Pages & Trim Margins Online Free | 123PDFWORLD',
    description:
      'Trim white margins, headers, or scanner borders from all or selected PDF pages accurately with live visual crop guides—100% offline.',
    h1: 'Crop PDF Margins & Trim Page Borders Online Free',
    intro:
      'Remove excess white space, dark photocopy edges, or unwanted running headers from PDF pages cleanly. Set top, right, bottom, and left crop margins in points, millimeters, or inches with a live crop boundary overlay.',
    highlights: [
      'Visual crop overlay shows the exact trim box on your document before saving.',
      'Apply trims across every page or target specific page ranges such as odd/even ranges.',
      'Preserves vector text selectability and print clarity with zero raster degradation.',
      '100% client-side execution with no file uploads or watermarks.',
    ],
    howToSteps: [
      'Choose a local PDF or select one from your 123PDFWORLD Library.',
      'Adjust top, right, bottom, and left crop values while watching the live page preview.',
      'Click Run Crop PDF to download the trimmed document instantly.',
    ],
    faqs: [
      {
        question: 'Does cropping a PDF reduce text quality?',
        answer:
          'No. Cropping updates the PDF CropBox and MediaBox coordinates directly, keeping all vector fonts and images sharp.',
      },
      {
        question: 'Can I crop only specific pages instead of the whole file?',
        answer:
          'Yes. Enter a page range like 1-3 or 5,8-12 to trim only the pages that need margin adjustment.',
      },
    ],
    relatedSlugs: ['reorder-rotate-pdf', 'split-pdf', 'print-ready-pdf', 'page-numbers'],
    priority: '0.8',
  },
  {
    slug: 'unlock-pdf',
    path: '/tools/unlock-pdf',
    name: 'Unlock PDF Password',
    shortLabel: 'Unlock PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'unlock',
    title: 'Unlock Password-Protected PDF Offline Free | 123PDFWORLD',
    description:
      'Remove owner editing/printing restrictions or open passwords from PDFs you own right inside your browser—zero server uploads.',
    h1: 'Unlock PDF Restrictions & Remove Passwords Locally',
    intro:
      'Need to print, merge, or archive a bank statement or PDF that you already have the password for? Unlock owner restrictions and remove password prompts completely offline so your password and document never leave your device.',
    highlights: [
      'Removes copy, print, and editing restrictions as well as user open passwords when you supply the valid password.',
      'Password and file bytes stay 100% in your local browser memory—never transmitted to any server.',
      'Produces a clean standard PDF ready for merging, editing, or archiving.',
      'Supports batch unlocking via the Batch PDF Processor tool.',
    ],
    howToSteps: [
      'Select your password-protected or restricted PDF file.',
      'Enter the document password if an open password is required.',
      'Click Run Unlock PDF to generate and download an unrestricted copy locally.',
    ],
    faqs: [
      {
        question: 'Is it safe to enter my bank statement password here?',
        answer:
          'Yes. 123PDFWORLD is a non-server browser service—both your PDF and password remain strictly inside your local device memory and are never uploaded.',
      },
      {
        question: 'Can this unlock a PDF if I do not know the open password?',
        answer:
          'Owner editing/printing restrictions can be cleared automatically, while strong user open-encrypted PDFs require entering the authorized password first.',
      },
    ],
    relatedSlugs: ['repair-pdf', 'batch-pdf', 'merge-pdf', 'redact-pdf'],
    priority: '0.8',
  },
  {
    slug: 'repair-pdf',
    path: '/tools/repair-pdf',
    name: 'Repair Corrupted PDF',
    shortLabel: 'Repair PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'repair',
    title: 'Repair Corrupted or Damaged PDF Free Offline | 123PDFWORLD',
    description:
      'Fix broken PDF headers, damaged cross-reference tables, and malformed pages locally in your browser and rebuild a clean ISO PDF.',
    h1: 'Repair Damaged & Corrupted PDF Files Offline',
    intro:
      'Recover PDFs that fail to open in viewers, show broken xref errors, or come out malformed from legacy scanners and government portals. 123PDFWORLD repairs structure locally and falls back to clean visual page reconstruction when streams are badly damaged.',
    highlights: [
      'Fixes broken headers, corrupt cross-reference (xref) tables, and missing EOF markers.',
      'Rebuilds clean ISO 32000-2 compliant output readable by all desktop and mobile viewers.',
      'Automatic fallback recovery mode rescues visible pages even from severely damaged files.',
      'Runs 100% locally in your browser with zero third-party uploads.',
    ],
    howToSteps: [
      'Upload the damaged PDF file from your computer.',
      'Enter a password if the file is encrypted, then click Run Repair PDF.',
      'Preview the recovered pages and download your rebuilt clean PDF.',
    ],
    faqs: [
      {
        question: 'What kinds of PDF corruption can be repaired in the browser?',
        answer:
          'Broken xref tables, truncated trailers, invalid object streams, and malformed page trees can usually be rebuilt cleanly into a fresh standard PDF.',
      },
      {
        question: 'Will my original damaged file be overwritten?',
        answer:
          'No. The repair tool always creates a brand-new repaired copy for download so your original file stays untouched.',
      },
    ],
    relatedSlugs: ['unlock-pdf', 'pdf-to-pdfa', 'compress-pdf', 'print-ready-pdf'],
    priority: '0.8',
  },
  {
    slug: 'pdf-to-pdfa',
    path: '/tools/pdf-to-pdfa',
    name: 'Convert PDF to PDF/A-2b',
    shortLabel: 'PDF to PDF/A-2b',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'pdfa',
    title: 'Convert PDF to ISO PDF/A-2b Archive Free | 123PDFWORLD',
    description:
      'Convert standard PDFs to ISO 19005-2 PDF/A-2b archival format with embedded sRGB ICC profile, XMP metadata, and language tags offline.',
    h1: 'Convert PDF to ISO 19005-2 PDF/A-2b Archival Format',
    intro:
      'Prepare legal records, government submissions, academic theses, and long-term business archives in ISO PDF/A-2b format directly in your browser. Embeds calibrated sRGB ICC color output intent, synchronized UTF-8 XMP metadata, and document language tags.',
    highlights: [
      'Embeds ISO-compliant sRGB OutputIntent ICC color profile automatically.',
      'Writes synchronized UTF-8 XMP metadata with pdfaid:part=2 and conformance=B.',
      'Lets you set archival Title, Author, and BCP-47 Document Language tags cleanly.',
      '100% private client-side conversion with zero file uploads.',
    ],
    howToSteps: [
      'Upload your source PDF or select it from your Library.',
      'Fill in optional archival metadata (Title, Author, Language tag).',
      'Click Run PDF to PDF/A-2b to generate and download your archival PDF.',
    ],
    faqs: [
      {
        question: 'Why do courts, universities, and archives require PDF/A-2b?',
        answer:
          'PDF/A-2b standardizes color profiles, metadata, and self-contained page structure so documents open and print identically decades later.',
      },
      {
        question: 'Can I verify PDF/A compliance metadata in 123PDFWORLD?',
        answer:
          'Yes. Open any PDF in the Viewer & Editor and click Preflight to inspect its PDF/A tag, embedded fonts, and color profile.',
      },
    ],
    relatedSlugs: ['repair-pdf', 'print-ready-pdf', 'sign-pdf', 'compress-pdf'],
    priority: '0.8',
  },
  {
    slug: 'pdf-to-markdown',
    path: '/tools/pdf-to-markdown',
    name: 'Convert PDF to Markdown',
    shortLabel: 'PDF to Markdown',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'markdown',
    title: 'Convert PDF to Clean Markdown (.md) Free | 123PDFWORLD',
    description:
      'Extract headings, paragraphs, bullet lists, and tables from PDFs into clean UTF-8 Markdown (.md) for docs, Notion, Obsidian, and AI prompts.',
    h1: 'Convert PDF Documents to Clean UTF-8 Markdown (.md)',
    intro:
      'Turn PDF reports, manuals, and research papers into structured Markdown text with headings, bullet lists, page separators, and tables—ready to paste into GitHub, Notion, Obsidian, or LLM workflows.',
    highlights: [
      'Detects heading hierarchy, bulleted lists, paragraphs, and tabular rows automatically.',
      'Optional page break dividers and page number markers for long multi-page PDFs.',
      'Full UTF-8 Unicode support across English, Indian languages, and global scripts.',
      'One-click Copy to Clipboard or Download .md file—100% offline in your browser.',
    ],
    howToSteps: [
      'Select or upload any PDF document.',
      'Toggle page breaks and page number headers as needed.',
      'Click Run PDF to Markdown, then copy the clean output or download the .md file.',
    ],
    faqs: [
      {
        question: 'Does PDF to Markdown work with Notion, Obsidian, and GitHub?',
        answer:
          'Yes. Output uses clean standard GitHub-Flavored Markdown syntax with UTF-8 encoding that pastes directly into Notion, Obsidian, VS Code, and GitHub.',
      },
      {
        question: 'What if my PDF is a scanned image without selectable text?',
        answer:
          'First run it through our Offline PDF OCR tool to extract searchable text, or copy the OCR text directly.',
      },
    ],
    relatedSlugs: ['pdf-ocr', 'pdf-to-word', 'html-to-pdf', 'compare-pdf'],
    priority: '0.8',
  },
  {
    slug: 'word-to-pdf',
    path: '/tools/word-to-pdf',
    name: 'Convert Word to PDF',
    shortLabel: 'Word to PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'word-to-pdf',
    title: 'Convert Word (.docx) to PDF Free Offline | 123PDFWORLD',
    description:
      'Convert Microsoft Word (.docx) documents into clean paginated PDF files directly in your browser with full multilingual & Indic script support.',
    h1: 'Convert Word (.docx) to PDF Offline with Full Script Support',
    intro:
      'Convert .docx documents, letters, resumes, and multilingual reports into crisp, paginated PDF files locally in your browser—no Microsoft Office installation and no cloud upload required.',
    highlights: [
      'Preserves headings, paragraphs, lists, tables, and page pagination cleanly.',
      'Full Unicode shaping for English, Telugu, Hindi, Tamil, Arabic, and world languages.',
      'One-click handoff to add fillable form fields or digital signatures after conversion.',
      'Runs 100% privately inside your browser with zero file uploads.',
    ],
    howToSteps: [
      'Upload your .docx Word document from your computer.',
      'Click Run Word to PDF to render paginated PDF pages locally.',
      'Inspect the live preview, download your PDF, or click Add Fillable Form Fields.',
    ],
    faqs: [
      {
        question: 'Do I need Microsoft Word installed to convert DOCX to PDF?',
        answer:
          'No. 123PDFWORLD parses and paginates .docx files completely inside your web browser on Windows, Mac, Linux, or mobile.',
      },
      {
        question: 'Can I turn a Word document into a fillable PDF form?',
        answer:
          'Yes. You can either convert it here and click Add Fillable Form Fields, or upload the .docx directly inside the Fillable PDF Form Creator.',
      },
    ],
    relatedSlugs: ['pdf-to-word', 'pdf-form', 'excel-to-pdf', 'ppt-to-pdf'],
    priority: '0.85',
  },
  {
    slug: 'excel-to-pdf',
    path: '/tools/excel-to-pdf',
    name: 'Convert Excel to PDF',
    shortLabel: 'Excel to PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'excel-to-pdf',
    title: 'Convert Excel (.xlsx, .xls, .csv) to PDF Free | 123PDFWORLD',
    description:
      'Convert Excel spreadsheets and CSV tables into auto-fitted, readable PDF pages with portrait or landscape layout 100% locally in your browser.',
    h1: 'Convert Excel (.xlsx, .xls) & CSV Spreadsheets to PDF Free',
    intro:
      'Turn financial tables, attendance sheets, and multi-tab Excel workbooks into crisp, auto-fitted PDF documents without columns breaking awkwardly across pages.',
    highlights: [
      'Supports .xlsx, .xls, and .csv spreadsheets with multi-sheet pagination.',
      'Smart Auto, Portrait, or Landscape orientation to keep wide tables readable.',
      'Full Unicode and Indic text rendering inside spreadsheet cells.',
      '100% offline processing keeps sensitive financial spreadsheets strictly on your device.',
    ],
    howToSteps: [
      'Upload your .xlsx, .xls, or .csv file from your device.',
      'Choose Auto, Portrait, or Landscape page orientation.',
      'Click Run Excel to PDF to preview and download your clean PDF.',
    ],
    faqs: [
      {
        question: 'Will wide Excel tables get cut off on the right side?',
        answer:
          'Auto orientation detects wide tables and automatically switches to Landscape with smart column scaling so all columns fit cleanly.',
      },
      {
        question: 'Are my financial spreadsheets uploaded to a server?',
        answer:
          'Never. Spreadsheet parsing and PDF rendering execute entirely in your local browser.',
      },
    ],
    relatedSlugs: ['pdf-to-excel', 'word-to-pdf', 'pdf-form', 'ppt-to-pdf'],
    priority: '0.8',
  },
  {
    slug: 'ppt-to-pdf',
    path: '/tools/ppt-to-pdf',
    name: 'Convert PowerPoint to PDF',
    shortLabel: 'PowerPoint to PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'ppt-to-pdf',
    title: 'Convert PowerPoint (.pptx) to PDF Free Offline | 123PDFWORLD',
    description:
      'Convert PowerPoint .pptx slide decks into crisp widescreen PDF handouts preserving slide geometry and multilingual scripts—zero uploads.',
    h1: 'Convert PowerPoint (.pptx) Slide Decks to PDF Locally',
    intro:
      'Export classroom lectures, pitch decks, and training presentations from .pptx to universal PDF format right in your browser while preserving slide proportions and Unicode typography.',
    highlights: [
      'Preserves original slide dimensions (16:9 widescreen or 4:3) accurately.',
      'Renders English, Indian, and global language slide text cleanly.',
      'Instant live slide preview before downloading or saving to your Library.',
      '100% client-side execution with zero watermarks or upload limits.',
    ],
    howToSteps: [
      'Upload your .pptx PowerPoint deck.',
      'Click Run PowerPoint to PDF to generate crisp PDF slides locally.',
      'Preview each slide and download your finished PDF handout.',
    ],
    faqs: [
      {
        question: 'Does PowerPoint to PDF work without Microsoft PowerPoint?',
        answer:
          'Yes. It reads .pptx slides directly in your browser on any operating system with zero software installation.',
      },
      {
        question: 'Can I convert a PDF back into an editable PowerPoint deck?',
        answer:
          'Yes. Use our PDF to PowerPoint converter to turn PDF pages back into editable .pptx slides.',
      },
    ],
    relatedSlugs: ['pdf-to-ppt', 'word-to-pdf', 'excel-to-pdf', 'flipbook-reader'],
    priority: '0.8',
  },
  {
    slug: 'html-to-pdf',
    path: '/tools/html-to-pdf',
    name: 'Convert HTML to PDF',
    shortLabel: 'HTML to PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'html-to-pdf',
    title: 'Convert HTML File or Code to PDF Free Offline | 123PDFWORLD',
    description:
      'Turn .html files or pasted HTML markup with tables, headings, and lists into clean A4 or Letter PDF documents locally in your browser.',
    h1: 'Convert HTML Files & Markup to Structured PDF Offline',
    intro:
      'Convert invoices, documentation pages, or custom HTML templates into crisp A4 or US Letter PDFs directly in your browser—supporting headings, tables, lists, and multilingual text.',
    highlights: [
      'Paste HTML code directly or upload a local .html/.htm file.',
      'Choose A4 or US Letter page size in Portrait or Landscape mode.',
      'Clean typography and table formatting across all world scripts.',
      'Zero external rendering servers—your HTML content stays completely private.',
    ],
    howToSteps: [
      'Paste your HTML markup or upload an .html file.',
      'Choose A4 or Letter size and Portrait or Landscape orientation.',
      'Click Run HTML to PDF to preview and download your formatted PDF.',
    ],
    faqs: [
      {
        question: 'Can I paste an HTML invoice template and export it as an A4 PDF?',
        answer:
          'Yes. Paste your HTML table/invoice markup directly in the editor, pick A4 Portrait, and export a clean PDF immediately.',
      },
      {
        question: 'Does HTML to PDF send my markup to a headless cloud browser?',
        answer:
          'No. Everything renders locally in your own browser without touching any server.',
      },
    ],
    relatedSlugs: ['word-to-pdf', 'pdf-to-markdown', 'print-ready-pdf', 'pdf-to-pdfa'],
    priority: '0.75',
  },
  {
    slug: 'compare-pdf',
    path: '/tools/compare-pdf',
    name: 'Compare Two PDFs',
    shortLabel: 'Compare PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'compare',
    title: 'Compare Two PDF Files Side-by-Side Free | 123PDFWORLD',
    description:
      'Spot every visual pixel change and added or removed text line between two PDF versions side-by-side locally in your browser—100% private.',
    h1: 'Compare Two PDF Documents Side-by-Side (Visual & Text Diff)',
    intro:
      'Review contract revisions, legal drafts, and specification updates in seconds. 123PDFWORLD highlights exact pixel differences and line-by-line Unicode text additions and deletions completely offline.',
    highlights: [
      'Three inspection views: Visual Diff Overlay, Side-by-Side Page Comparison, and Line-by-Line Text Diff.',
      'Detects added lines, removed lines, and visual layout or graphic changes per page.',
      'Export a shareable PDF Comparison Summary Report with one click.',
      'Confidential legal contracts stay 100% on your machine—zero cloud uploads.',
    ],
    howToSteps: [
      'Select Original PDF (A) and Revised PDF (B) from your device or Library.',
      'Click Run Compare PDF to analyze both documents locally page by page.',
      'Switch between Overlay, Side-by-Side, and Text Diff tabs to inspect every change.',
    ],
    faqs: [
      {
        question: 'Does Compare PDF catch both text edits and visual graphic changes?',
        answer:
          'Yes. It runs both a pixel-level visual comparison and a line-by-line Unicode text diff on every page.',
      },
      {
        question: 'Is it safe to compare confidential legal agreements?',
        answer:
          'Yes. Both PDFs are compared purely in your local browser memory and are never uploaded to any server.',
      },
    ],
    relatedSlugs: ['redact-pdf', 'edit-pdf-text', 'sign-pdf', 'pdf-to-markdown'],
    priority: '0.85',
  },
  {
    slug: 'redact-pdf',
    path: '/tools/redact-pdf',
    name: 'Permanently Redact PDF',
    shortLabel: 'Permanent Redact',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'redact',
    title: 'Permanently Redact Sensitive PDF Text Free | 123PDFWORLD',
    description:
      'Irreversibly scrub names, emails, phone numbers, SSNs, and account numbers from PDFs by burning redacted pages locally—zero uploads.',
    h1: 'Permanently Redact & Scrub Sensitive Data from PDFs Offline',
    intro:
      'Do not just draw a black rectangle over private text where anyone can still copy-paste it underneath. 123PDFWORLD permanently burns redacted regions into flat pixels on affected pages so hidden text is completely destroyed.',
    highlights: [
      'Auto-detect and scrub Email addresses, Phone numbers, and SSN / Card number patterns.',
      'Enter custom keywords or phrases (names, account numbers, case IDs) to redact across all pages.',
      'True irreversible raster burn destroys underlying PDF text operators on redacted pages.',
      'Runs 100% locally in your browser so sensitive files never leave your computer.',
    ],
    howToSteps: [
      'Upload the PDF containing sensitive information.',
      'Type custom words/phrases or enable auto-redaction for Emails, Phones, and SSN/Card numbers.',
      'Check the live redaction preview and click Run Permanent Redact to download the scrubbed PDF.',
    ],
    faqs: [
      {
        question: 'Can someone copy or extract text underneath the black redaction boxes?',
        answer:
          'No. Affected pages are flattened into raster images after burning the opaque boxes, permanently eliminating the underlying text data.',
      },
      {
        question: 'Are unredacted pages kept untouched?',
        answer:
          'Yes. Only pages containing matched sensitive regions are raster-burned; unaffected pages remain original.',
      },
    ],
    relatedSlugs: ['unlock-pdf', 'watermark', 'compare-pdf', 'sign-pdf'],
    priority: '0.85',
  },
  {
    slug: 'print-ready-pdf',
    path: '/tools/print-ready-pdf',
    name: 'Print-Ready PDF Converter',
    shortLabel: 'Print-Ready PDF',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'print-ready',
    title: 'Print-Ready Grayscale & B&W PDF Converter Free | 123PDFWORLD',
    description:
      'Convert PDFs to calibrated Full Color, True Grayscale, or Ink-Saver High-Contrast B&W at 150 or 300 DPI with built-in CMYK/font preflight.',
    h1: 'Convert PDFs to Print-Ready Full Color, Grayscale & Ink-Saver B&W',
    intro:
      'Eliminate missing-font surprises at print shops and slash toner costs on office laser printers. Convert any PDF into flattened 150 DPI or 300 DPI Print-Ready Full Color, True Grayscale, or High-Contrast Black-and-White right in your browser.',
    highlights: [
      'Three calibrated profiles: Full Color (sRGB Print), True Grayscale (256-shade laser), and High-Contrast B&W (removes gray scan backgrounds).',
      'Selectable 150 DPI (fast office print) or 300 DPI (sharp print-shop quality) output.',
      'Automatic Print Preflight Audit warns about CMYK/spot colors and unembedded fonts before export.',
      'Cancellable low-memory page rendering runs 100% offline with zero uploads.',
    ],
    howToSteps: [
      'Upload your PDF or select it from your Library and check the automatic Print Preflight summary.',
      'Pick Full Color, True Grayscale, or High-Contrast B&W and choose 150 DPI or 300 DPI.',
      'Click Run Print-Ready PDF to generate and download your print-safe document.',
    ],
    faqs: [
      {
        question: 'How does High-Contrast B&W save printer ink?',
        answer:
          'It cleans light gray shadows and paper backgrounds from scanned documents into pure white while keeping text crisp black.',
      },
      {
        question: 'Does flattening fonts prevent Telugu or custom fonts from breaking at print shops?',
        answer:
          'Yes. Flattening renders every glyph accurately at 150 or 300 DPI so any printer prints exactly what you see on screen.',
      },
    ],
    relatedSlugs: ['compress-pdf', 'pdf-to-pdfa', 'batch-pdf', 'crop-pdf'],
    priority: '0.8',
  },
  {
    slug: 'batch-pdf',
    path: '/tools/batch-pdf',
    name: 'Batch PDF Processor',
    shortLabel: 'Batch PDF Processor',
    category: 'PDF Tools & Forms',
    section: 'tools',
    toolId: 'batch-process',
    title: 'Batch Process Multiple PDFs & Download ZIP Free | 123PDFWORLD',
    description:
      'Compress, watermark, number, rotate, unlock, or convert multiple PDFs to grayscale sequentially in your browser and download one ZIP archive.',
    h1: 'Batch PDF Processor — Process Multiple PDFs into One ZIP Offline',
    intro:
      'Save hours of repetitive clicking. Queue multiple PDFs from your computer or Library and apply Compression, Watermarks, Page Numbers, Rotation, Unlocking, or Print-Ready Grayscale sequentially with automatic memory cleanup between files.',
    highlights: [
      'Processes PDFs one by one with automatic canvas cleanup so your browser tab stays fast and responsive.',
      'Supports 7 batch actions: Recommended/Extreme Compress, Watermark, Page Numbers, Rotate, Unlock, and Grayscale.',
      'Live per-file status badges, progress bar, and instant Cancel button.',
      'Packs all processed PDFs automatically into a single downloadable .zip archive—100% locally.',
    ],
    howToSteps: [
      'Click Add PDFs to select multiple local PDF files (or click Add from Library).',
      'Choose your batch operation (Compress, Watermark, Page Numbers, Rotate, Unlock, or Grayscale).',
      'Click Process PDFs & Download ZIP to run the queue locally and download your single ZIP file.',
    ],
    faqs: [
      {
        question: 'How many PDFs can I process in a single browser batch?',
        answer:
          'Because 123PDFWORLD is a non-server free service running in browser memory, batches support up to 180 MB total in the browser (and up to 500 MB in Desktop Reader).',
      },
      {
        question: 'Can I stop a batch job midway if I picked the wrong setting?',
        answer:
          'Yes. Click the Cancel button at any time to stop the queue immediately without freezing your browser.',
      },
    ],
    relatedSlugs: ['compress-pdf', 'watermark', 'merge-pdf', 'print-ready-pdf'],
    priority: '0.85',
  },

  // --- Organize & Optimize (4 dedicated feature pages -> /organize) ---
  {
    slug: 'merge-pdf',
    path: '/tools/merge-pdf',
    name: 'Merge PDF Files',
    shortLabel: 'Merge PDF',
    category: 'Organize & Optimize',
    section: 'organizer',
    title: 'Merge Multiple PDF Files Free Offline | 123PDFWORLD',
    description:
      'Combine multiple PDF documents into one clean PDF file locally in your browser with page reordering, rotation, and compression in one window.',
    h1: 'Merge Multiple PDF Files into One Document — 100% Offline',
    intro:
      'Combine invoices, certificates, scanned notes, and multi-chapter reports into one unified PDF right inside your browser. Unlike single-purpose sites that make you upload and re-upload across pages, 123PDFWORLD lets you merge, reorder, rotate, and compress in one workspace.',
    highlights: [
      'Combine multiple PDFs in seconds with zero server uploads and no daily task caps.',
      'Reorder individual pages, jump pages to a target page number, or rotate sideways scans in the same window.',
      'Preserve original bookmarks, vector clarity, and print fidelity.',
      'Download instantly or save directly to your offline browser Library.',
    ],
    howToSteps: [
      'Open or upload the PDFs you want to combine into your 123PDFWORLD workspace.',
      'Select the documents to merge in the Merge PDFs panel and set your combined filename.',
      'Click Merge Selected PDFs, then download or further compress your merged file in one click.',
    ],
    faqs: [
      {
        question: 'Is there a daily limit on how many PDFs I can merge for free?',
        answer:
          'No. 123PDFWORLD is 100% free with no hourly or daily merge limits, and every merge happens locally on your device.',
      },
      {
        question: 'Can I reorder or delete pages right after merging?',
        answer:
          'Yes. The merged PDF opens straight in the same Organizer window so you can drag pages, move to a specific page number, rotate, or compress immediately.',
      },
    ],
    relatedSlugs: ['split-pdf', 'compress-pdf', 'reorder-rotate-pdf', 'batch-pdf'],
    priority: '0.9',
  },
  {
    slug: 'split-pdf',
    path: '/tools/split-pdf',
    name: 'Split & Extract PDF Pages',
    shortLabel: 'Split PDF',
    category: 'Organize & Optimize',
    section: 'organizer',
    title: 'Split PDF & Extract Specific Pages Free | 123PDFWORLD',
    description:
      'Extract selected pages or custom ranges from any PDF into a brand-new PDF document locally in your browser—no uploads, no watermarks.',
    h1: 'Split PDF & Extract Custom Page Ranges Free Offline',
    intro:
      'Pull out just the pages you need from bulky reports, books, or scanned bundles. Select thumbnails visually or enter page ranges to create a clean new PDF in seconds without sending private documents to any cloud server.',
    highlights: [
      'Click visual page thumbnails or type exact page ranges (e.g. 1-4, 9, 12-15) to extract.',
      'Zoom into any page thumbnail before deciding whether to keep, extract, or delete it.',
      'Keep your original PDF untouched while exporting the extracted pages cleanly.',
      '100% offline processing with instant download.',
    ],
    howToSteps: [
      'Open your PDF in the Organizer workspace.',
      'Select the pages you want to extract using the thumbnail checkboxes or range selector.',
      'Click Split Selected into New PDF and download your extracted document immediately.',
    ],
    faqs: [
      {
        question: 'Does splitting a PDF modify or delete my original file?',
        answer:
          'No. Splitting creates a separate new PDF containing only your chosen pages while leaving your original file intact.',
      },
      {
        question: 'Can I split a large PDF into smaller files to stay under email limits?',
        answer:
          'Yes. Extract chapters or page chunks into separate PDFs, or combine splitting with local compression for minimal file sizes.',
      },
    ],
    relatedSlugs: ['merge-pdf', 'reorder-rotate-pdf', 'compress-pdf', 'crop-pdf'],
    priority: '0.85',
  },
  {
    slug: 'compress-pdf',
    path: '/tools/compress-pdf',
    name: 'Compress PDF Online',
    shortLabel: 'Compress PDF',
    category: 'Organize & Optimize',
    section: 'organizer',
    title: 'Compress PDF File Size Free Offline | 123PDFWORLD',
    description:
      'Shrink large PDF files locally in your browser with Extreme, Recommended, and Lossless presets plus live progress and Cancel—zero uploads.',
    h1: 'Compress PDF File Size Locally Without Uploading Files',
    intro:
      'Reduce oversized PDFs for email attachments, job applications, and government portal upload caps right on your device. Pick from calibrated Extreme (96 DPI), Recommended (144 DPI), or High-Quality Lossless presets with live before/after size savings.',
    highlights: [
      'Three calibrated compression presets: Extreme (smallest), Recommended (balanced), and High Quality (lossless structure).',
      'Smart Low-Memory page processing with live progress counter and instant Cancel button.',
      'Shows exact original vs. compressed size and percentage saved before you download.',
      '100% private on-device processing—no server uploads or watermarks.',
    ],
    howToSteps: [
      'Open your PDF in the Organizer & Compressor workspace.',
      'Pick Extreme, Recommended, or High Quality compression preset.',
      'Click Compress PDF, check the reduced file size, and click Save & Download.',
    ],
    faqs: [
      {
        question: 'How much smaller can my PDF get with local compression?',
        answer:
          'Scanned and image-heavy PDFs often shrink by 50%–85% using Recommended or Extreme presets while remaining crisp and readable.',
      },
      {
        question: 'Can I compress multiple PDFs at once?',
        answer:
          'Yes. Open our Batch PDF Processor to compress a whole list of PDFs sequentially and download them in one ZIP.',
      },
    ],
    relatedSlugs: ['batch-pdf', 'merge-pdf', 'print-ready-pdf', 'split-pdf'],
    priority: '0.9',
  },
  {
    slug: 'reorder-rotate-pdf',
    path: '/tools/reorder-rotate-pdf',
    name: 'Reorder, Move & Rotate PDF',
    shortLabel: 'Reorder & Rotate PDF',
    category: 'Organize & Optimize',
    section: 'organizer',
    title: 'Reorder, Move to Page No. & Rotate PDF Free | 123PDFWORLD',
    description:
      'Drag thumbnails, jump any page directly to a target page number, rotate sideways scans 90°/180°, and delete blank pages locally in one window.',
    h1: 'Reorder Pages, Move to Target Page Number & Rotate PDFs',
    intro:
      'Fix messy scanned PDFs fast without endless drag-and-drop scrolling. Inspect any page in a full-screen zoom modal, type an exact target page number to move it instantly, rotate sideways pages, and delete blanks in one unified workspace.',
    highlights: [
      'Direct "Move to Page No." jump input — move page 42 straight to page 3 in one click.',
      'Full-screen Zoom Preview modal to inspect fine print before rotating, moving, or deleting.',
      'Rotate individual pages or all pages 90°, 180°, or 270° and delete unwanted blank pages.',
      'Runs 100% locally in your browser with instant ISO-compliant PDF saving.',
    ],
    howToSteps: [
      'Open your PDF in the Organizer workspace to view all page thumbnails.',
      'Drag pages, rotate sideways scans, or open Zoom Preview to type a target page number.',
      'Click Save Changes and download your cleanly organized PDF.',
    ],
    faqs: [
      {
        question: 'How does Move to Target Page Number work?',
        answer:
          'Open any page thumbnail in Zoom Preview (or use the move control), type the exact destination page number (0 for beginning), and the page jumps there immediately.',
      },
      {
        question: 'Does rotating pages lose quality?',
        answer:
          'No. Page rotation updates the native PDF /Rotate metadata cleanly without re-encoding images or text.',
      },
    ],
    relatedSlugs: ['merge-pdf', 'split-pdf', 'crop-pdf', 'compress-pdf'],
    priority: '0.8',
  },

  // --- Edit, Read & Sign (5 dedicated feature pages -> /editor) ---
  {
    slug: 'edit-pdf-text',
    path: '/tools/edit-pdf-text',
    name: 'Edit PDF Text In-Place',
    shortLabel: 'Edit PDF Text',
    category: 'Edit, Read & Sign',
    section: 'viewer',
    title: 'Edit PDF Text Directly On Page Free | 123PDFWORLD',
    description:
      'Click and edit existing PDF text directly on the page with font/background matching, PC local fonts, and Indic script support—100% offline.',
    h1: 'Edit PDF Text Directly On-Page with Font & Background Matching',
    intro:
      'Fix typos, update dates, or revise paragraphs directly on your PDF page without awkward floating white boxes. 123PDFWORLD samples the original paper background, matches font family and ink color, lets you pick your PC system fonts, and supports English plus 22 Indian and world scripts.',
    highlights: [
      'Click directly on existing PDF text to edit words in-place while matching background color and typography.',
      'Load your own PC System Fonts via the Local Font Access picker (Chrome/Edge) for seamless styling.',
      'Add highlights, sticky notes, whiteout boxes, shapes, freehand drawings, stamps, and images.',
      'Save directly over the original local file in Chrome/Edge or download a flattened PDF with zero uploads.',
    ],
    howToSteps: [
      'Open any PDF from your computer (or click Open Direct in Chrome/Edge to save in-place).',
      'Choose Edit Text to click existing lines directly, or use Text, Highlight, Whiteout, and Stamp tools.',
      'Save directly back to your file or download your updated PDF cleanly.',
    ],
    faqs: [
      {
        question: 'Can I edit PDF text in Telugu, Hindi, Tamil, or other Indian languages?',
        answer:
          'Yes. 123PDFWORLD includes built-in Unicode and Indic script shaping so regional language edits bake cleanly into the saved PDF.',
      },
      {
        question: 'Can I save my edits straight back to the original PDF file on my PC?',
        answer:
          'Yes. In Chrome or Edge, open your PDF with Open Direct and click Save Over File to update it in-place without creating duplicate downloads.',
      },
    ],
    relatedSlugs: ['sign-pdf', 'pdf-form', 'translate-pdf', 'redact-pdf'],
    priority: '0.9',
  },
  {
    slug: 'sign-pdf',
    path: '/tools/sign-pdf',
    name: 'Sign PDF, Multi-DSC & MCA V3 Forms',
    shortLabel: 'Sign PDF & MCA DSC',
    category: 'Edit, Read & Sign',
    section: 'viewer',
    title: 'Sign PDF with Multi-DSC, MCA V3 & X.509 Tokens | 123PDFWORLD',
    description:
      'True incremental multi-DSC USB token signing for MCA V3 PDFs (DIR-12, AOC-4, MGT-7) with DIN1###/DIN2### auto-detection, X.509 PFX, and handwritten eSign offline.',
    h1: 'Sign PDF with True Incremental Multi-DSC, MCA V3 Auto-Box & X.509 Certificates',
    intro:
      'Sign agreements, invoices, and Indian MCA V3 filings (Form DIR-12, AOC-4, MGT-7, INC-22) without uploading private keys or breaking prior signatures. 123PDFWORLD uses true ISO 32000 incremental PDF signing so multiple sequential Director, Manager, and CA/CS USB DSC tokens validate cleanly, and auto-detects MCA V3 DIN1### and DIN2### signature boxes automatically.',
    highlights: [
      'True ISO 32000 incremental PDF updates—apply multiple sequential USB DSC signatures without invalidating earlier signers.',
      'Automatic MCA V3 DIN1### / DIN2### signature placeholder detection for Form DIR-12, AOC-4, MGT-7, and corporate filings.',
      'Cryptographic X.509 (.pfx / .p12) and Windows/Linux USB DSC hardware token signing executed 100% locally.',
      'Also includes handwritten draw pad, typed signature styles, and transparent PNG signature image upload.',
    ],
    howToSteps: [
      'Open your PDF or MCA V3 form inside the 123PDFWORLD Viewer & Editor (or Desktop Reader for USB DSC tokens).',
      'Click Sign / DSC—existing MCA DIN1### / DIN2### boxes and AcroForm signature fields are highlighted automatically.',
      'Pick your USB DSC token, .pfx/.p12 certificate, or handwritten eSign and click Sign to append a valid incremental signature.',
    ],
    faqs: [
      {
        question: 'Does 123PDFWORLD support multiple sequential USB DSC signatures on MCA V3 forms?',
        answer:
          'Yes. True incremental PDF signing appends each new PKCS#7 signature revision without rewriting earlier bytes, preserving both Director (DIN1###) and Practicing Professional CA/CS (DIN2###) signatures.',
      },
      {
        question: 'Are my PFX certificate or USB DSC private keys ever uploaded to a server?',
        answer:
          'Never. Cryptographic PKCS#7 / CMS PDF signing runs strictly on your own device so your private key never leaves your computer or USB token.',
      },
      {
        question: 'Can I sign existing PDF digital signature form fields?',
        answer:
          'Yes. Clicking any AcroForm or MCA V3 signature box opens the signing dialog directly and embeds your signature cleanly inside the box.',
      },
    ],
    relatedSlugs: ['blockchain-pdf-protect', 'edit-pdf-text', 'pdf-form', 'pdf-to-pdfa'],
    priority: '0.95',
  },
  {
    slug: 'flipbook-reader',
    path: '/tools/flipbook-reader',
    name: '3D PDF Flipbook Reader',
    shortLabel: 'PDF Flipbook Reader',
    category: 'Edit, Read & Sign',
    section: 'viewer',
    title: 'Free Online 3D PDF Flipbook Reader | 123PDFWORLD',
    description:
      'Read any PDF like a realistic two-page magazine or book with smooth page-turning flipbook mode, dark themes, and Read Aloud—100% offline.',
    h1: 'Read Any PDF as an Interactive 3D Flipbook Magazine Offline',
    intro:
      'Transform e-books, catalogs, brochures, and study PDFs into an enjoyable two-page book reading experience right in your browser. Turn pages smoothly with keyboard arrows or clicks, toggle sepia/dark reading themes, and listen hands-free with Read Aloud.',
    highlights: [
      'Realistic two-page spread flipbook mode with smooth page-turn transitions.',
      'Works instantly on any local PDF without uploading your book or catalog to a third-party hosting site.',
      'Combines Flipbook mode with bookmarks, zoom, dark/sepia reading modes, and Read Aloud voice playback.',
      'Available on Web, Desktop Reader (Windows/Linux), Android, and Chrome Extension.',
    ],
    howToSteps: [
      'Open any PDF book, brochure, or magazine in 123PDFWORLD.',
      'Toggle Flipbook Mode in the viewer top toolbar to switch into two-page book view.',
      'Use arrow keys, swipe gestures, or page corners to turn pages naturally.',
    ],
    faqs: [
      {
        question: 'Do I have to upload my e-book or brochure online to view it as a flipbook?',
        answer:
          'No. Unlike hosted flipbook services, 123PDFWORLD renders your local PDF as a flipbook privately on your own device.',
      },
      {
        question: 'Does Flipbook mode work with large multi-page PDF books?',
        answer:
          'Yes. Smart offscreen canvas memory recycling keeps multi-page books smooth without exhausting browser RAM.',
      },
    ],
    relatedSlugs: ['pdf-read-aloud', 'translate-pdf', 'edit-pdf-text', 'ppt-to-pdf'],
    priority: '0.85',
  },
  {
    slug: 'pdf-read-aloud',
    path: '/tools/pdf-read-aloud',
    name: 'PDF Read Aloud & Audiobook',
    shortLabel: 'PDF Read Aloud',
    category: 'Edit, Read & Sign',
    section: 'viewer',
    title: 'Free PDF Read Aloud & Audiobook Voice Reader | 123PDFWORLD',
    description:
      'Listen to any PDF hands-free with live word/line highlighting, Audiobook mode, adjustable speed, and English plus Indian language voices offline.',
    h1: 'PDF Read Aloud, Audiobook & Voice Reader (English & Indian Languages)',
    intro:
      'Give your eyes a break and turn textbooks, reports, and novels into instant audiobooks. 123PDFWORLD highlights each line as it reads aloud, supports English, Telugu, Hindi, Tamil, and global voices, and works smoothly on Web, Desktop, and Android.',
    highlights: [
      'Three playback styles: Standard Read Aloud, expressive Audiobook pacing, and rhythmic Sing mode.',
      'Synchronized live line highlighting and automatic page scrolling as speech progresses.',
      'Supports system voices plus built-in offline speech fallback for English and Indian scripts.',
      'Adjustable reading speed, pause/resume, and jump-to-any-page narration.',
    ],
    howToSteps: [
      'Open any PDF document or e-book in the Viewer & Editor.',
      'Click the Read Aloud speaker button and pick Read, Audiobook, or Sing mode.',
      'Adjust speed or language voice and listen hands-free while lines highlight automatically.',
    ],
    faqs: [
      {
        question: 'Does PDF Read Aloud work on scanned PDFs too?',
        answer:
          'Yes. If a PDF is a scanned image, run our built-in Offline OCR first so the voice reader can narrate every page cleanly.',
      },
      {
        question: 'Can I use PDF Read Aloud offline without an internet connection?',
        answer:
          'Yes. It uses your device voices and bundled offline speech synthesis so you can listen even in airplane mode.',
      },
    ],
    relatedSlugs: ['flipbook-reader', 'translate-pdf', 'pdf-ocr', 'edit-pdf-text'],
    priority: '0.85',
  },
  {
    slug: 'translate-pdf',
    path: '/tools/translate-pdf',
    name: 'Translate PDF In-Place',
    shortLabel: 'Translate PDF',
    category: 'Edit, Read & Sign',
    section: 'viewer',
    title: 'Translate PDF Pages In-Place Free (22+ Languages) | 123PDFWORLD',
    description:
      'Translate full PDF pages or selected paragraphs right on top of the original layout across Telugu, Hindi, Tamil, Spanish, French, and 22+ languages.',
    h1: 'Translate PDF Pages & Selected Areas In-Place Without Breaking Layout',
    intro:
      'Read foreign-language manuals, government notices, and study PDFs effortlessly. Translate an entire page or drag over any paragraph to overlay the translated text right over the original document while keeping tables, images, and diagrams intact.',
    highlights: [
      'Overlay translations directly over the original PDF layout — toggle original vs. translated text anytime.',
      'Supports English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Arabic, Spanish, French, German, Japanese, and more.',
      'Convert any translated block into a permanent editable PDF text box and save the translated PDF.',
      'Works cleanly with both native digital PDFs and OCR-extracted scanned pages.',
    ],
    howToSteps: [
      'Open your PDF in the Viewer & Editor and select your target translation language.',
      'Click Translate Page or drag over any specific area on the page to translate just that section.',
      'Read the live overlay, toggle back to original anytime, or convert it to permanent saved PDF text.',
    ],
    faqs: [
      {
        question: 'Can I save a translated PDF as a new PDF file?',
        answer:
          'Yes. Click Convert to Edit on translated blocks or flatten your overlays to export a clean translated PDF.',
      },
      {
        question: 'Does it support Indian regional languages like Telugu and Hindi?',
        answer:
          'Yes. Translations render in native Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and other Unicode fonts clearly.',
      },
    ],
    relatedSlugs: ['pdf-ocr', 'edit-pdf-text', 'pdf-read-aloud', 'flipbook-reader'],
    priority: '0.85',
  },

  // --- OCR & Format Conversion (5 dedicated feature pages -> /convert) ---
  {
    slug: 'pdf-ocr',
    path: '/tools/pdf-ocr',
    name: 'Offline Telugu, Hindi, Tamil & 22 Indian Languages PDF OCR',
    shortLabel: 'Indic & Global OCR',
    category: 'OCR & Format Conversion',
    section: 'ai-studio',
    title: 'Free Offline PDF OCR: Telugu, Hindi, Tamil & 22 Indian Languages | 123PDFWORLD',
    description:
      'Extract searchable Unicode text offline from scanned PDFs in Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Urdu & English.',
    h1: 'Offline Multilingual PDF OCR — Telugu, Hindi, Tamil, Kannada, Malayalam & 22 Indian Languages',
    intro:
      'Turn scanned books, land records, government notices, and photographed notes into accurate, searchable Unicode text directly in your browser. Built-in WebAssembly OCR runs offline across English and all 22 scheduled Indian languages—Telugu (తెలుగు), Hindi (हिन्दी), Tamil (தமிழ்), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Bengali (বাংলা), Marathi (मराठी), Gujarati (ગુજરાતી), Punjabi (ਪੰਜਾਬੀ), Odia (ଓଡ଼ିଆ), Assamese (অসমীয়া), Urdu (اردو), and Sanskrit (संस्कृतम्)—with zero server uploads.',
    highlights: [
      'Dedicated offline models for Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, Sanskrit, and English.',
      'Automatic multi-page chunking handles long scanned regional books and government PDFs smoothly without crashing.',
      'Export recognized Unicode text directly into editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), or plain text.',
      '100% private local browser OCR with zero per-page fees and zero server uploads.',
    ],
    howToSteps: [
      'Upload a scanned PDF or open one from your Library in the OCR & Convert workspace.',
      'Select the document language (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Urdu, English, or multi-script).',
      'Run OCR locally, then copy the Unicode text or export directly to Word, Excel, or PowerPoint.',
    ],
    faqs: [
      {
        question: 'Which specific Indian languages does 123PDFWORLD Offline OCR support?',
        answer:
          '123PDFWORLD supports Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, Sanskrit, and all 22 scheduled Indian languages using local WebAssembly OCR.',
      },
      {
        question: 'Are my scanned Indian-language documents sent to an external OCR server?',
        answer:
          'No. Offline OCR runs 100% locally inside your browser using WebAssembly so confidential records never leave your device.',
      },
    ],
    relatedSlugs: ['pdf-to-word', 'pdf-to-excel', 'camera-pdf-scanner', 'translate-pdf'],
    priority: '0.95',
  },
  {
    slug: 'pdf-to-word',
    path: '/tools/pdf-to-word',
    name: 'Convert PDF to Word (.docx)',
    shortLabel: 'PDF to Word',
    category: 'OCR & Format Conversion',
    section: 'ai-studio',
    title: 'Convert PDF to Editable Word (.docx) Free | 123PDFWORLD',
    description:
      'Convert native and scanned PDFs into editable Microsoft Word (.docx) files preserving headings, tables, images, and Unicode fonts offline.',
    h1: 'Convert PDF to Editable Microsoft Word (.docx) Locally',
    intro:
      'Transform locked PDF contracts, resumes, and scanned documents into cleanly formatted Microsoft Word (.docx) files right in your browser. Preserves page size, headings, multi-column sections, tables, colors, embedded images, and Indian/world scripts.',
    highlights: [
      'Reconstructs editable paragraphs, tables, borders, colors, and embedded images into real .docx elements.',
      'Handles both digital PDFs and scanned PDFs via built-in multilingual OCR.',
      'Preserves Unicode and Indian scripts cleanly inside Microsoft Word and LibreOffice.',
      '100% free with zero daily task caps and zero server uploads.',
    ],
    howToSteps: [
      'Upload your PDF file in the OCR & Convert workspace.',
      'Choose Word (.docx) export mode (enable OCR if your PDF is a scan).',
      'Click Convert to generate and download your editable .docx document locally.',
    ],
    faqs: [
      {
        question: 'Can I convert a scanned PDF into an editable Word file?',
        answer:
          'Yes. Built-in offline OCR recognizes scanned text across English and Indian languages before building the editable .docx file.',
      },
      {
        question: 'Will my PDF leave my computer during conversion?',
        answer:
          'No. All PDF parsing, OCR, and .docx generation happen locally inside your browser.',
      },
    ],
    relatedSlugs: ['word-to-pdf', 'pdf-ocr', 'pdf-to-excel', 'pdf-to-markdown'],
    priority: '0.9',
  },
  {
    slug: 'pdf-to-excel',
    path: '/tools/pdf-to-excel',
    name: 'Convert PDF to Excel (.xlsx)',
    shortLabel: 'PDF to Excel',
    category: 'OCR & Format Conversion',
    section: 'ai-studio',
    title: 'Convert PDF Tables to Excel (.xlsx) Free | 123PDFWORLD',
    description:
      'Extract PDF financial statements, invoices, and data tables into clean editable Microsoft Excel (.xlsx) spreadsheets locally—zero uploads.',
    h1: 'Convert PDF Tables & Statements to Editable Excel (.xlsx)',
    intro:
      'Stop retyping numbers from bank statements, price lists, and tabular reports. 123PDFWORLD detects rows, columns, headers, and numeric values directly from PDFs and exports ready-to-edit .xlsx spreadsheets privately on your device.',
    highlights: [
      'Detects table gridlines, column widths, merged headers, and numeric values automatically.',
      'Multi-page PDFs export cleanly across structured spreadsheet rows or tabs.',
      'Supports scanned tabular PDFs via built-in offline OCR.',
      'Financial statements never touch any third-party server.',
    ],
    howToSteps: [
      'Upload your tabular PDF in the OCR & Convert workspace.',
      'Select Excel (.xlsx) as the output format.',
      'Run the local converter and download your ready-to-edit .xlsx spreadsheet.',
    ],
    faqs: [
      {
        question: 'Is it safe to convert bank statements from PDF to Excel here?',
        answer:
          'Yes. Because 123PDFWORLD is a non-server browser service, your bank statements never leave your device.',
      },
      {
        question: 'Can I convert my edited Excel sheet back into a PDF?',
        answer:
          'Yes. Use our Excel to PDF tool to export any .xlsx or .csv file back into a crisp auto-fitted PDF.',
      },
    ],
    relatedSlugs: ['excel-to-pdf', 'pdf-to-word', 'pdf-ocr', 'unlock-pdf'],
    priority: '0.85',
  },
  {
    slug: 'pdf-to-ppt',
    path: '/tools/pdf-to-ppt',
    name: 'Convert PDF to PowerPoint',
    shortLabel: 'PDF to PowerPoint',
    category: 'OCR & Format Conversion',
    section: 'ai-studio',
    title: 'Convert PDF to PowerPoint (.pptx) Free Offline | 123PDFWORLD',
    description:
      'Convert PDF slides and brochures into editable Microsoft PowerPoint (.pptx) decks preserving exact aspect ratios and visuals locally.',
    h1: 'Convert PDF Documents into Editable PowerPoint (.pptx) Slides',
    intro:
      'Turn PDF handouts, lecture decks, and visual reports back into clean PowerPoint (.pptx) presentations directly in your browser—preserving original slide aspect ratio, headings, bullets, and visual backgrounds.',
    highlights: [
      'Matches original widescreen 16:9 or standard 4:3 page proportions accurately.',
      'Extracts editable slide text and embedded graphics cleanly into native .pptx slides.',
      'Works with both native PDFs and scanned slide handouts via offline OCR.',
      '100% private client-side conversion with zero watermarks.',
    ],
    howToSteps: [
      'Upload your PDF deck in the OCR & Convert workspace.',
      'Choose PowerPoint (.pptx) export.',
      'Click Convert to download your editable .pptx presentation immediately.',
    ],
    faqs: [
      {
        question: 'Can I edit the text inside the exported PowerPoint file?',
        answer:
          'Yes. Text elements are placed as editable PowerPoint text boxes rather than locked flat screenshots.',
      },
      {
        question: 'Does PDF to PowerPoint work on Mac, Linux, and Windows?',
        answer:
          'Yes. It runs in any modern browser and generates standard .pptx files compatible with Microsoft PowerPoint, Google Slides, and LibreOffice Impress.',
      },
    ],
    relatedSlugs: ['ppt-to-pdf', 'pdf-to-images', 'pdf-to-word', 'flipbook-reader'],
    priority: '0.8',
  },
  {
    slug: 'pdf-to-images',
    path: '/tools/pdf-to-images',
    name: 'Convert PDF to PNG, JPG & SVG',
    shortLabel: 'PDF to Images',
    category: 'OCR & Format Conversion',
    section: 'ai-studio',
    title: 'Convert PDF to High-Res PNG, JPG, WebP & SVG | 123PDFWORLD',
    description:
      'Export PDF pages as ultra-sharp PNG, JPG, WebP, or SVG images locally in your browser with selectable resolution and instant download.',
    h1: 'Convert PDF Pages to High-Resolution PNG, JPG, WebP & SVG',
    intro:
      'Need crisp PDF pages for social media, WhatsApp sharing, slides, or graphic design? Render any or all pages of a PDF into high-DPI PNG, JPG, WebP, or scalable SVG images directly on your device with zero quality compression surprises.',
    highlights: [
      'Four output formats: lossless PNG, compact JPG, modern WebP, and crisp SVG.',
      'Adjustable export DPI for sharp text, diagrams, and charts.',
      'Download individual pages or export all pages in one batch cleanly.',
      'Runs 100% offline in your browser with zero uploads.',
    ],
    howToSteps: [
      'Upload your PDF in the OCR & Convert workspace.',
      'Pick PNG, JPG, WebP, or SVG format and choose your target quality/DPI.',
      'Click Export Images to save crisp page images straight to your device.',
    ],
    faqs: [
      {
        question: 'Which image format should I pick for PDF pages with sharp text?',
        answer:
          'Choose PNG or SVG for razor-sharp text and diagrams, or JPG/WebP for smaller file sizes on photo-heavy pages.',
      },
      {
        question: 'Can I also convert multiple photos back into a single PDF?',
        answer:
          'Yes. Use our Photo to PDF tool to combine JPG, PNG, and WebP photos into a clean multi-page A4 PDF.',
      },
    ],
    relatedSlugs: ['photo-to-pdf', 'print-ready-pdf', 'pdf-to-ppt', 'compress-pdf'],
    priority: '0.8',
  },

  // --- Scan to PDF (2 dedicated feature pages -> /scanner) ---
  {
    slug: 'camera-pdf-scanner',
    path: '/tools/camera-pdf-scanner',
    name: 'Camera & Hardware PDF Scanner',
    shortLabel: 'Camera PDF Scanner',
    category: 'Scan to PDF',
    section: 'scanner',
    title: 'Free Webcam, Phone & Flatbed PDF Scanner | 123PDFWORLD',
    description:
      'Scan paper documents into crisp multi-page A4 PDFs with your webcam, smartphone camera, or desktop flatbed scanner using 4-corner flattening.',
    h1: 'Live Webcam, Phone Camera & Hardware Flatbed PDF Scanner',
    intro:
      'Turn paper contracts, ID cards, receipts, and textbook chapters into straight, print-clean multi-page A4 PDFs straight from your browser. Features automatic 4-corner perspective dewarping, Flat Paper shadow removal, and optional local WIA/SANE/AirScan desktop flatbed scanner support.',
    highlights: [
      'Live laptop webcam and smartphone rear-camera capture with instant page framing.',
      'Precision 4-corner perspective flattening straightens angled desk photos into crisp A4 pages.',
      'Four clean scan filters: Original Color, Flat Paper shadow removal, Crisp Document, and B&W Ink.',
      'Connects directly to local desktop flatbed & ADF scanners via optional loopback bridge—zero cloud relay.',
    ],
    howToSteps: [
      'Open the Scanner workspace and click Start Camera (or connect your local flatbed scanner).',
      'Capture one or more pages, adjust the 4 document corners, and pick Flat Paper or B&W Ink filter.',
      'Reorder pages if needed and click Save Multi-Page PDF to download or edit immediately.',
    ],
    faqs: [
      {
        question: 'Are photos captured by my camera uploaded to any server?',
        answer:
          'No. Camera video frames, perspective cropping, filters, and PDF assembly run 100% locally on your device.',
      },
      {
        question: 'Can I run OCR on documents I scan with my phone or webcam?',
        answer:
          'Yes. Save your scanned PDF and open it straight in OCR & Convert to extract searchable text in English or 22 Indian languages.',
      },
    ],
    relatedSlugs: ['photo-to-pdf', 'pdf-ocr', 'compress-pdf', 'sign-pdf'],
    priority: '0.85',
  },
  {
    slug: 'photo-to-pdf',
    path: '/tools/photo-to-pdf',
    name: 'Convert Photos to PDF',
    shortLabel: 'Photo to PDF',
    category: 'Scan to PDF',
    section: 'scanner',
    title: 'Convert Photos & Images (JPG, PNG) to A4 PDF Free | 123PDFWORLD',
    description:
      'Combine JPG, PNG, and WebP photos into a clean multi-page A4 PDF with automatic perspective straightening and Flat Paper filters offline.',
    h1: 'Convert Photos & Gallery Images (JPG, PNG, WebP) to A4 PDF',
    intro:
      'Import photos of handwritten notes, certificates, bills, or ID documents from your phone or computer and assemble them into one neat, print-ready A4 PDF. Crop skewed corners, brighten dim shadows, and reorder pages locally.',
    highlights: [
      'Supports JPG, PNG, and WebP photos imported in batch from your device.',
      'Built-in 4-corner perspective crop and shadow-removing Flat Paper / B&W Ink filters.',
      'Drag to reorder pages, rotate sideways shots, and fit cleanly onto standard A4 PDF pages.',
      '100% offline execution—private ID and receipt photos never leave your device.',
    ],
    howToSteps: [
      'Click Import Photos in the Scanner workspace and select your JPG, PNG, or WebP images.',
      'Optionally crop document edges and apply Flat Paper or Crisp Document filters.',
      'Click Save Multi-Page PDF to download your combined A4 PDF immediately.',
    ],
    faqs: [
      {
        question: 'Can I combine 20 phone photos into a single A4 PDF?',
        answer:
          'Yes. Import all your photos together, arrange them in the right order, and export one clean multi-page A4 PDF.',
      },
      {
        question: 'Will my photos lose sharpness when converted to PDF?',
        answer:
          'No. Images are fitted cleanly to high-resolution A4 pages, and you can optionally compress the final PDF if you need a smaller email attachment.',
      },
    ],
    relatedSlugs: ['camera-pdf-scanner', 'pdf-to-images', 'compress-pdf', 'merge-pdf'],
    priority: '0.85',
  },
];

export const FEATURE_PAGES_BY_PATH: Record<string, FeaturePageDef> = Object.fromEntries(
  FEATURE_PAGES.map((f) => [f.path.toLowerCase(), f]),
);

export const FEATURE_PAGES_BY_SLUG: Record<string, FeaturePageDef> = Object.fromEntries(
  FEATURE_PAGES.map((f) => [f.slug.toLowerCase(), f]),
);

export const FEATURE_PAGE_BY_TOOL_ID: Partial<Record<FeatureToolId, FeaturePageDef>> =
  Object.fromEntries(
    FEATURE_PAGES.filter((f): f is FeaturePageDef & { toolId: FeatureToolId } => Boolean(f.toolId)).map(
      (f) => [f.toolId, f],
    ),
  );

export function findFeaturePageByPath(pathname: string): FeaturePageDef | null {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  if (!normalized) return null;
  if (FEATURE_PAGES_BY_PATH[normalized]) {
    return FEATURE_PAGES_BY_PATH[normalized];
  }
  // Friendly aliases (e.g. /tools/forms -> /tools/pdf-form)
  if (normalized === '/tools/forms' || normalized === '/tools/pdf-forms') {
    return FEATURE_PAGES_BY_SLUG['pdf-form'] || null;
  }
  if (normalized === '/tools/omr-generator' || normalized === '/tools/omr') {
    return FEATURE_PAGES_BY_SLUG['omr-sheet-generator'] || null;
  }
  if (normalized === '/tools/crop') return FEATURE_PAGES_BY_SLUG['crop-pdf'] || null;
  if (normalized === '/tools/unlock') return FEATURE_PAGES_BY_SLUG['unlock-pdf'] || null;
  if (normalized === '/tools/repair') return FEATURE_PAGES_BY_SLUG['repair-pdf'] || null;
  if (normalized === '/tools/pdfa') return FEATURE_PAGES_BY_SLUG['pdf-to-pdfa'] || null;
  if (normalized === '/tools/markdown') return FEATURE_PAGES_BY_SLUG['pdf-to-markdown'] || null;
  if (normalized === '/tools/compare') return FEATURE_PAGES_BY_SLUG['compare-pdf'] || null;
  if (normalized === '/tools/redact') return FEATURE_PAGES_BY_SLUG['redact-pdf'] || null;
  if (normalized === '/tools/print-ready') return FEATURE_PAGES_BY_SLUG['print-ready-pdf'] || null;
  if (normalized === '/tools/batch-process') return FEATURE_PAGES_BY_SLUG['batch-pdf'] || null;
  return null;
}

export function getFeaturePathForToolId(toolId: FeatureToolId): string {
  return FEATURE_PAGE_BY_TOOL_ID[toolId]?.path || '/tools';
}
