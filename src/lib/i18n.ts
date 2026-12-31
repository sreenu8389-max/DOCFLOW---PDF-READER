import { useEffect, useState } from 'react';
import {
  applyFullWebsiteTranslation,
  isDomTranslating,
  seedDomTranslationGlossary,
  subscribeDomTranslationStatus,
} from './domTranslator';

export type UiLanguageCode =
  | 'en'
  | 'hi'
  | 'te'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'ur'
  | 'ar'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'ru'
  | 'zh'
  | 'ja'
  | 'ko';

export interface UiLanguageMeta {
  code: UiLanguageCode;
  nativeName: string;
  englishName: string;
  bcp47: string;
  dir: 'ltr' | 'rtl';
}

export const UI_LANGUAGES: UiLanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', bcp47: 'en-US', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', bcp47: 'hi-IN', dir: 'ltr' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', bcp47: 'te-IN', dir: 'ltr' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', bcp47: 'ta-IN', dir: 'ltr' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', bcp47: 'kn-IN', dir: 'ltr' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', bcp47: 'ml-IN', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', bcp47: 'bn-IN', dir: 'ltr' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', bcp47: 'mr-IN', dir: 'ltr' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', bcp47: 'gu-IN', dir: 'ltr' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', bcp47: 'pa-IN', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', bcp47: 'ur-PK', dir: 'rtl' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', bcp47: 'ar-SA', dir: 'rtl' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', bcp47: 'es-ES', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', bcp47: 'fr-FR', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', bcp47: 'de-DE', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', bcp47: 'pt-BR', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', bcp47: 'ru-RU', dir: 'ltr' },
  { code: 'zh', nativeName: '中文', englishName: 'Chinese', bcp47: 'zh-CN', dir: 'ltr' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', bcp47: 'ja-JP', dir: 'ltr' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', bcp47: 'ko-KR', dir: 'ltr' },
];

export type TranslationKey =
  | 'nav.library'
  | 'nav.viewer'
  | 'nav.scanner'
  | 'nav.organizer'
  | 'nav.tools'
  | 'nav.ocrConvert'
  | 'nav.downloads'
  | 'header.language'
  | 'header.searchPlaceholder'
  | 'tools.suiteTitle'
  | 'tools.subtitle'
  | 'tools.filterPlaceholder'
  | 'tools.catCore'
  | 'tools.catConvert'
  | 'tools.catPro'
  | 'tools.pageNumbers'
  | 'tools.watermark'
  | 'tools.crop'
  | 'tools.protect'
  | 'tools.unlock'
  | 'tools.repair'
  | 'tools.pdfa'
  | 'tools.markdown'
  | 'tools.wordToPdf'
  | 'tools.excelToPdf'
  | 'tools.pptToPdf'
  | 'tools.htmlToPdf'
  | 'tools.forms'
  | 'tools.omrGenerator'
  | 'tools.compare'
  | 'tools.redact'
  | 'tools.printReady'
  | 'tools.batchProcess'
  | 'tools.run'
  | 'tools.processing'
  | 'tools.downloadPdf'
  | 'tools.saveToLibrary'
  | 'tools.savedInLibrary'
  | 'tools.chooseLocalPdf'
  | 'tools.sourcePdf';

const EN_DICT: Record<TranslationKey, string> = {
  'nav.library': 'Home',
  'nav.viewer': 'Viewer & Editor',
  'nav.scanner': 'Scanner',
  'nav.organizer': 'Organize',
  'nav.tools': 'PDF Tools',
  'nav.ocrConvert': 'OCR & Convert',
  'nav.downloads': 'Downloads',
  'header.language': 'Language',
  'header.searchPlaceholder': 'Search documents...',
  'tools.suiteTitle': 'PDF Tools Suite',
  'tools.subtitle': '100% Local & ISO Compliant',
  'tools.filterPlaceholder': 'Filter 16 PDF tools...',
  'tools.catCore': 'Core PDF',
  'tools.catConvert': 'Convert to PDF',
  'tools.catPro': 'Pro & Security',
  'tools.pageNumbers': 'Add Page Numbers',
  'tools.watermark': 'Add Watermark',
  'tools.crop': 'Crop PDF',
  'tools.protect': 'Protect & Blockchain Seal',
  'tools.unlock': 'Unlock PDF',
  'tools.repair': 'Repair PDF',
  'tools.pdfa': 'PDF to PDF/A-2b',
  'tools.markdown': 'PDF to Markdown',
  'tools.wordToPdf': 'Word to PDF',
  'tools.excelToPdf': 'Excel to PDF',
  'tools.pptToPdf': 'PowerPoint to PDF',
  'tools.htmlToPdf': 'HTML to PDF',
  'tools.forms': 'PDF Forms',
  'tools.omrGenerator': 'OMR Answer Sheet',
  'tools.compare': 'Compare PDF',
  'tools.redact': 'Permanent Redact',
  'tools.printReady': 'Print-Ready PDF',
  'tools.batchProcess': 'Batch PDF Processor',
  'tools.run': 'Run',
  'tools.processing': 'Processing locally...',
  'tools.downloadPdf': 'Download PDF',
  'tools.saveToLibrary': 'Save to Library',
  'tools.savedInLibrary': 'Saved in Library',
  'tools.chooseLocalPdf': 'Choose Local PDF',
  'tools.sourcePdf': 'Source PDF Document',
};

const TRANSLATIONS: Record<UiLanguageCode, Partial<Record<TranslationKey, string>>> = {
  en: EN_DICT,
  hi: {
    'nav.library': 'होम',
    'nav.viewer': 'व्यूअर और एडिटर',
    'nav.scanner': 'स्कैनर',
    'nav.organizer': 'व्यवस्थित करें',
    'nav.tools': 'PDF टूल्स',
    'nav.ocrConvert': 'OCR और कन्वर्ट',
    'nav.downloads': 'डाउनलोड',
    'header.language': 'भाषा',
    'header.searchPlaceholder': 'दस्तावेज़ खोजें...',
    'tools.suiteTitle': 'PDF टूल्स सूट',
    'tools.subtitle': '100% लोकल और ISO मानक',
    'tools.filterPlaceholder': '14 PDF टूल्स खोजें...',
    'tools.catCore': 'मुख्य PDF टूल्स',
    'tools.catConvert': 'PDF में बदलें',
    'tools.catPro': 'प्रो और सुरक्षा',
    'tools.pageNumbers': 'पेज नंबर जोड़ें',
    'tools.watermark': 'वॉटरमार्क जोड़ें',
    'tools.crop': 'PDF क्रॉप करें',
    'tools.unlock': 'PDF अनलॉक करें',
    'tools.repair': 'PDF रिपेयर करें',
    'tools.pdfa': 'PDF से PDF/A-2b',
    'tools.markdown': 'PDF से Markdown',
    'tools.wordToPdf': 'Word से PDF',
    'tools.excelToPdf': 'Excel से PDF',
    'tools.pptToPdf': 'PowerPoint से PDF',
    'tools.htmlToPdf': 'HTML से PDF',
    'tools.forms': 'PDF फ़ॉर्म',
    'tools.compare': 'PDF तुलना करें',
    'tools.redact': 'स्थायी रिडैक्ट',
    'tools.run': 'चलाएँ',
    'tools.processing': 'लोकल प्रोसेसिंग...',
    'tools.downloadPdf': 'PDF डाउनलोड करें',
    'tools.saveToLibrary': 'लाइब्रेरी में सहेजें',
    'tools.savedInLibrary': 'लाइब्रेरी में सहेजा गया',
    'tools.chooseLocalPdf': 'लोकल PDF चुनें',
    'tools.sourcePdf': 'स्रोत PDF दस्तावेज़',
  },
  te: {
    'nav.library': 'హోమ్',
    'nav.viewer': 'వ్యూయర్ & ఎడిటర్',
    'nav.scanner': 'స్కానర్',
    'nav.organizer': 'ఆర్గనైజ్',
    'nav.tools': 'PDF టూల్స్',
    'nav.ocrConvert': 'OCR & కన్వర్ట్',
    'nav.downloads': 'డౌన్‌లోడ్స్',
    'header.language': 'భాష',
    'header.searchPlaceholder': 'డాక్యుమెంట్లను వెతకండి...',
    'tools.suiteTitle': 'PDF టూల్స్ సూట్',
    'tools.subtitle': '100% లోకల్ & ISO ప్రమాణం',
    'tools.filterPlaceholder': '14 PDF టూల్స్ ఫిల్టర్ చేయండి...',
    'tools.catCore': 'ముఖ్య PDF టూల్స్',
    'tools.catConvert': 'PDF లోకి మార్చండి',
    'tools.catPro': 'ప్రో & భద్రత',
    'tools.pageNumbers': 'పేజీ నంబర్లు జోడించండి',
    'tools.watermark': 'వాటర్‌మార్క్ జోడించండి',
    'tools.crop': 'PDF క్రాప్ చేయండి',
    'tools.unlock': 'PDF అన్‌లాక్ చేయండి',
    'tools.repair': 'PDF రిపేర్ చేయండి',
    'tools.pdfa': 'PDF నుండి PDF/A-2b',
    'tools.markdown': 'PDF నుండి Markdown',
    'tools.wordToPdf': 'Word నుండి PDF',
    'tools.excelToPdf': 'Excel నుండి PDF',
    'tools.pptToPdf': 'PowerPoint నుండి PDF',
    'tools.htmlToPdf': 'HTML నుండి PDF',
    'tools.forms': 'PDF ఫారమ్‌లు',
    'tools.compare': 'PDF పోల్చండి',
    'tools.redact': 'శాశ్వత రిడాక్షన్',
    'tools.run': 'నడుపు',
    'tools.processing': 'లోకల్‌గా ప్రాసెస్ అవుతోంది...',
    'tools.downloadPdf': 'PDF డౌన్‌లోడ్ చేయండి',
    'tools.saveToLibrary': 'లైబ్రరీలో సేవ్ చేయండి',
    'tools.savedInLibrary': 'లైబ్రరీలో సేవ్ అయింది',
    'tools.chooseLocalPdf': 'లోకల్ PDF ఎంచుకోండి',
    'tools.sourcePdf': 'మూల PDF డాక్యుమెంట్',
  },
  ta: {
    'nav.library': 'முகப்பு',
    'nav.viewer': 'காட்சி & திருத்தி',
    'nav.scanner': 'ஸ்கேனர்',
    'nav.organizer': 'ஒழுங்கமை',
    'nav.tools': 'PDF கருவிகள்',
    'nav.ocrConvert': 'OCR & மாற்று',
    'nav.downloads': 'பதிவிறக்கங்கள்',
    'header.language': 'மொழி',
    'tools.suiteTitle': 'PDF கருவிகள் தொகுப்பு',
    'tools.subtitle': '100% உள்ளூர் & ISO தரம்',
    'tools.catCore': 'முக்கிய PDF',
    'tools.catConvert': 'PDF ஆக மாற்று',
    'tools.catPro': 'ப்ரோ & பாதுகாப்பு',
    'tools.pageNumbers': 'பக்க எண்கள் சேர்',
    'tools.watermark': 'வாட்டர்மார்க் சேர்',
    'tools.crop': 'PDF வெட்டு',
    'tools.unlock': 'PDF திற',
    'tools.repair': 'PDF சரிசெய்',
    'tools.pdfa': 'PDF → PDF/A-2b',
    'tools.markdown': 'PDF → Markdown',
    'tools.wordToPdf': 'Word → PDF',
    'tools.excelToPdf': 'Excel → PDF',
    'tools.pptToPdf': 'PowerPoint → PDF',
    'tools.htmlToPdf': 'HTML → PDF',
    'tools.forms': 'PDF படிவங்கள்',
    'tools.compare': 'PDF ஒப்பிடு',
    'tools.redact': 'நிரந்தர மறைப்பு',
    'tools.run': 'இயக்கு',
    'tools.processing': 'செயலாக்கப்படுகிறது...',
    'tools.downloadPdf': 'PDF பதிவிறக்கு',
    'tools.saveToLibrary': 'நூலகத்தில் சேமி',
    'tools.savedInLibrary': 'நூலகத்தில் சேமிக்கப்பட்டது',
    'tools.chooseLocalPdf': 'PDF கோப்பைத் தேர்ந்தெடு',
    'tools.sourcePdf': 'மூல PDF ஆவணம்',
  },
  kn: {
    'nav.library': 'ಮುಖಪುಟ',
    'nav.viewer': 'ವೀಕ್ಷಕ ಮತ್ತು ಸಂಪಾದಕ',
    'nav.scanner': 'ಸ್ಕ್ಯಾನರ್',
    'nav.organizer': 'ಸಂಘಟಿಸಿ',
    'nav.tools': 'PDF ಉಪಕರಣಗಳು',
    'nav.ocrConvert': 'OCR ಮತ್ತು ಪರಿವರ್ತನೆ',
    'nav.downloads': 'ಡೌನ್‌ಲೋಡ್‌ಗಳು',
    'header.language': 'ಭಾಷೆ',
    'tools.suiteTitle': 'PDF ಉಪಕರಣಗಳ ಸೂಟ್',
    'tools.pageNumbers': 'ಪುಟ ಸಂಖ್ಯೆ ಸೇರಿಸಿ',
    'tools.watermark': 'ವಾಟರ್‌ಮಾರ್ಕ್ ಸೇರಿಸಿ',
    'tools.crop': 'PDF ಕ್ರಾಪ್ ಮಾಡಿ',
    'tools.unlock': 'PDF ಅನ್‌ಲಾಕ್ ಮಾಡಿ',
    'tools.repair': 'PDF ದುರಸ್ತಿ ಮಾಡಿ',
    'tools.forms': 'PDF ಫಾರ್ಮ್‌ಗಳು',
    'tools.compare': 'PDF ಹೋಲಿಸಿ',
    'tools.redact': 'ಶಾಶ್ವತ ಮರೆಮಾಚುವಿಕೆ',
    'tools.downloadPdf': 'PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    'tools.saveToLibrary': 'ಲೈಬ್ರರಿಯಲ್ಲಿ ಉಳಿಸಿ',
  },
  ml: {
    'nav.library': 'ഹോം',
    'nav.viewer': 'വ്യൂവർ & എഡിറ്റർ',
    'nav.scanner': 'സ്കാനർ',
    'nav.organizer': 'ക്രമീകരിക്കുക',
    'nav.tools': 'PDF ടൂളുകൾ',
    'nav.ocrConvert': 'OCR & കൺവേർട്ട്',
    'nav.downloads': 'ഡൗൺലോഡുകൾ',
    'header.language': 'ഭാഷ',
    'tools.suiteTitle': 'PDF ടൂൾസ് സ്യൂട്ട്',
    'tools.pageNumbers': 'പേജ് നമ്പറുകൾ ചേർക്കുക',
    'tools.watermark': 'വാട്ടർമാർക്ക് ചേർക്കുക',
    'tools.crop': 'PDF ക്രോപ്പ് ചെയ്യുക',
    'tools.unlock': 'PDF അൺലോക്ക് ചെയ്യുക',
    'tools.repair': 'PDF റിപ്പയർ ചെയ്യുക',
    'tools.forms': 'PDF ഫോമുകൾ',
    'tools.compare': 'PDF താരതമ്യം ചെയ്യുക',
    'tools.redact': 'സ്ഥിരമായ റിഡാക്ഷൻ',
    'tools.downloadPdf': 'PDF ഡൗൺലോഡ്',
    'tools.saveToLibrary': 'ലൈബ്രറിയിൽ സേവ് ചെയ്യുക',
  },
  bn: {
    'nav.library': 'হোম',
    'nav.viewer': 'ভিউয়ার ও এডিটর',
    'nav.scanner': 'স্ক্যানার',
    'nav.organizer': 'সাজান',
    'nav.tools': 'PDF টুলস',
    'nav.ocrConvert': 'OCR ও কনভার্ট',
    'nav.downloads': 'ডাউনলোড',
    'header.language': 'ভাষা',
    'tools.suiteTitle': 'PDF টুলস স্যুট',
    'tools.pageNumbers': 'পৃষ্ঠা নম্বর যোগ করুন',
    'tools.watermark': 'ওয়াটারমার্ক যোগ করুন',
    'tools.crop': 'PDF ক্রপ করুন',
    'tools.unlock': 'PDF আনলক করুন',
    'tools.repair': 'PDF মেরামত করুন',
    'tools.forms': 'PDF ফর্ম',
    'tools.compare': 'PDF তুলনা করুন',
    'tools.redact': 'স্থায়ী রিড্যাকশন',
    'tools.downloadPdf': 'PDF ডাউনলোড করুন',
    'tools.saveToLibrary': 'লাইব্রেরিতে সংরক্ষণ করুন',
  },
  mr: {
    'nav.library': 'होम',
    'nav.viewer': 'व्ह्यूअर व एडिटर',
    'nav.scanner': 'स्कॅनर',
    'nav.organizer': 'व्यवस्थित करा',
    'nav.tools': 'PDF साधने',
    'nav.ocrConvert': 'OCR व रूपांतरण',
    'nav.downloads': 'डाउनलोड्स',
    'header.language': 'भाषा',
    'tools.suiteTitle': 'PDF साधने संच',
    'tools.pageNumbers': 'पृष्ठ क्रमांक जोडा',
    'tools.watermark': 'वॉटरमार्क जोडा',
    'tools.crop': 'PDF क्रॉप करा',
    'tools.unlock': 'PDF अनलॉक करा',
    'tools.repair': 'PDF दुरुस्त करा',
    'tools.forms': 'PDF फॉर्म',
    'tools.compare': 'PDF तुलना करा',
    'tools.redact': 'कायमचे रिडॅक्ट करा',
    'tools.downloadPdf': 'PDF डाउनलोड करा',
    'tools.saveToLibrary': 'लायब्ररीत जतन करा',
  },
  gu: {
    'nav.library': 'હોમ',
    'nav.viewer': 'વ્યૂઅર અને એડિટર',
    'nav.scanner': 'સ્કેનર',
    'nav.organizer': 'ગોઠવો',
    'nav.tools': 'PDF ટૂલ્સ',
    'nav.ocrConvert': 'OCR અને કન્વર્ટ',
    'nav.downloads': 'ડાઉનલોડ્સ',
    'header.language': 'ભાષા',
    'tools.suiteTitle': 'PDF ટૂલ્સ સ્યુટ',
    'tools.pageNumbers': 'પેજ નંબર ઉમેરો',
    'tools.watermark': 'વોટરમાર્ક ઉમેરો',
    'tools.crop': 'PDF ક્રોપ કરો',
    'tools.unlock': 'PDF અનલોક કરો',
    'tools.repair': 'PDF રિપેર કરો',
    'tools.forms': 'PDF ફોર્મ્સ',
    'tools.compare': 'PDF સરખાવો',
    'tools.redact': 'કાયમી રિડેક્ટ',
    'tools.downloadPdf': 'PDF ડાઉનલોડ કરો',
    'tools.saveToLibrary': 'લાઇબ્રેરીમાં સાચવો',
  },
  pa: {
    'nav.library': 'ਹੋਮ',
    'nav.viewer': 'ਵਿਊਅਰ ਅਤੇ ਐਡੀਟਰ',
    'nav.scanner': 'ਸਕੈਨਰ',
    'nav.organizer': 'ਵਿਵਸਥਿਤ ਕਰੋ',
    'nav.tools': 'PDF ਟੂਲਜ਼',
    'nav.ocrConvert': 'OCR ਅਤੇ ਕਨਵਰਟ',
    'nav.downloads': 'ਡਾਊਨਲੋਡ',
    'header.language': 'ਭਾਸ਼ਾ',
    'tools.suiteTitle': 'PDF ਟੂਲਜ਼ ਸੂਟ',
    'tools.pageNumbers': 'ਪੰਨਾ ਨੰਬਰ ਸ਼ਾਮਲ ਕਰੋ',
    'tools.watermark': 'ਵਾਟਰਮਾਰਕ ਸ਼ਾਮਲ ਕਰੋ',
    'tools.crop': 'PDF ਕ੍ਰੌਪ ਕਰੋ',
    'tools.unlock': 'PDF ਅਨਲੌਕ ਕਰੋ',
    'tools.repair': 'PDF ਰਿਪੇਅਰ ਕਰੋ',
    'tools.forms': 'PDF ਫਾਰਮ',
    'tools.compare': 'PDF ਤੁਲਨਾ ਕਰੋ',
    'tools.redact': 'ਪੱਕੀ ਰਿਡੈਕਸ਼ਨ',
    'tools.downloadPdf': 'PDF ਡਾਊਨਲੋਡ ਕਰੋ',
    'tools.saveToLibrary': 'ਲਾਇਬ੍ਰੇਰੀ ਵਿੱਚ ਸੇਵ ਕਰੋ',
  },
  ur: {
    'nav.library': 'ہوم',
    'nav.viewer': 'ویور اور ایڈیٹر',
    'nav.scanner': 'اسکینر',
    'nav.organizer': 'ترتیب دیں',
    'nav.tools': 'PDF ٹولز',
    'nav.ocrConvert': 'OCR اور کنورٹ',
    'nav.downloads': 'ڈاؤن لوڈز',
    'header.language': 'زبان',
    'tools.suiteTitle': 'PDF ٹولز سوٹ',
    'tools.subtitle': '100% مقامی اور ISO معیار',
    'tools.catCore': 'بنیادی PDF',
    'tools.catConvert': 'PDF میں تبدیل کریں',
    'tools.catPro': 'پرو اور سیکیورٹی',
    'tools.pageNumbers': 'صفحہ نمبر شامل کریں',
    'tools.watermark': 'واٹر مارک شامل کریں',
    'tools.crop': 'PDF کراپ کریں',
    'tools.unlock': 'PDF ان لاک کریں',
    'tools.repair': 'PDF مرمت کریں',
    'tools.forms': 'PDF فارمز',
    'tools.compare': 'PDF موازنہ کریں',
    'tools.redact': 'مستقل اخفاء',
    'tools.run': 'چلائیں',
    'tools.downloadPdf': 'PDF ڈاؤن لوڈ کریں',
    'tools.saveToLibrary': 'لائبریری میں محفوظ کریں',
  },
  ar: {
    'nav.library': 'الرئيسية',
    'nav.viewer': 'العارض والمحرر',
    'nav.scanner': 'الماسح الضوئي',
    'nav.organizer': 'تنظيم',
    'nav.tools': 'أدوات PDF',
    'nav.ocrConvert': 'OCR والتحويل',
    'nav.downloads': 'التنزيلات',
    'header.language': 'اللغة',
    'header.searchPlaceholder': 'البحث في المستندات...',
    'tools.suiteTitle': 'مجموعة أدوات PDF',
    'tools.subtitle': 'محلي 100% ومتوافق مع ISO',
    'tools.filterPlaceholder': 'تصفية 14 أداة PDF...',
    'tools.catCore': 'أدوات PDF الأساسية',
    'tools.catConvert': 'التحويل إلى PDF',
    'tools.catPro': 'الأدوات المتقدمة والأمان',
    'tools.pageNumbers': 'إضافة أرقام الصفحات',
    'tools.watermark': 'إضافة علامة مائية',
    'tools.crop': 'قص PDF',
    'tools.unlock': 'إلغاء قفل PDF',
    'tools.repair': 'إصلاح PDF',
    'tools.pdfa': 'PDF إلى PDF/A-2b',
    'tools.markdown': 'PDF إلى Markdown',
    'tools.wordToPdf': 'Word إلى PDF',
    'tools.excelToPdf': 'Excel إلى PDF',
    'tools.pptToPdf': 'PowerPoint إلى PDF',
    'tools.htmlToPdf': 'HTML إلى PDF',
    'tools.forms': 'نماذج PDF',
    'tools.compare': 'مقارنة PDF',
    'tools.redact': 'تنقيح دائم',
    'tools.run': 'تشغيل',
    'tools.processing': 'جارٍ المعالجة محلياً...',
    'tools.downloadPdf': 'تنزيل PDF',
    'tools.saveToLibrary': 'حفظ في المكتبة',
    'tools.savedInLibrary': 'محفوظ في المكتبة',
    'tools.chooseLocalPdf': 'اختر ملف PDF محلي',
    'tools.sourcePdf': 'مستند PDF المصدر',
  },
  es: {
    'nav.library': 'Inicio',
    'nav.viewer': 'Visor y Editor',
    'nav.scanner': 'Escáner',
    'nav.organizer': 'Organizar',
    'nav.tools': 'Herramientas PDF',
    'nav.ocrConvert': 'OCR y Convertir',
    'nav.downloads': 'Descargas',
    'header.language': 'Idioma',
    'tools.suiteTitle': 'Suite de Herramientas PDF',
    'tools.subtitle': '100% Local y Estándar ISO',
    'tools.catCore': 'PDF Básico',
    'tools.catConvert': 'Convertir a PDF',
    'tools.catPro': 'Pro y Seguridad',
    'tools.pageNumbers': 'Añadir Números de Página',
    'tools.watermark': 'Añadir Marca de Agua',
    'tools.crop': 'Recortar PDF',
    'tools.unlock': 'Desbloquear PDF',
    'tools.repair': 'Reparar PDF',
    'tools.pdfa': 'PDF a PDF/A-2b',
    'tools.markdown': 'PDF a Markdown',
    'tools.wordToPdf': 'Word a PDF',
    'tools.excelToPdf': 'Excel a PDF',
    'tools.pptToPdf': 'PowerPoint a PDF',
    'tools.htmlToPdf': 'HTML a PDF',
    'tools.forms': 'Formularios PDF',
    'tools.compare': 'Comparar PDF',
    'tools.redact': 'Censura Permanente',
    'tools.run': 'Ejecutar',
    'tools.processing': 'Procesando localmente...',
    'tools.downloadPdf': 'Descargar PDF',
    'tools.saveToLibrary': 'Guardar en Biblioteca',
    'tools.savedInLibrary': 'Guardado en Biblioteca',
    'tools.chooseLocalPdf': 'Elegir PDF local',
    'tools.sourcePdf': 'Documento PDF de origen',
  },
  fr: {
    'nav.library': 'Accueil',
    'nav.viewer': 'Lecteur & Éditeur',
    'nav.scanner': 'Scanner',
    'nav.organizer': 'Organiser',
    'nav.tools': 'Outils PDF',
    'nav.ocrConvert': 'OCR & Convertir',
    'nav.downloads': 'Téléchargements',
    'header.language': 'Langue',
    'tools.suiteTitle': 'Suite d’Outils PDF',
    'tools.subtitle': '100% Local & Norme ISO',
    'tools.catCore': 'PDF Essentiel',
    'tools.catConvert': 'Convertir en PDF',
    'tools.catPro': 'Pro & Sécurité',
    'tools.pageNumbers': 'Numéroter les Pages',
    'tools.watermark': 'Ajouter un Filigrane',
    'tools.crop': 'Rogner PDF',
    'tools.unlock': 'Déverrouiller PDF',
    'tools.repair': 'Réparer PDF',
    'tools.pdfa': 'PDF vers PDF/A-2b',
    'tools.markdown': 'PDF vers Markdown',
    'tools.wordToPdf': 'Word vers PDF',
    'tools.excelToPdf': 'Excel vers PDF',
    'tools.pptToPdf': 'PowerPoint vers PDF',
    'tools.htmlToPdf': 'HTML vers PDF',
    'tools.forms': 'Formulaires PDF',
    'tools.compare': 'Comparer PDF',
    'tools.redact': 'Biffure Permanente',
    'tools.run': 'Exécuter',
    'tools.processing': 'Traitement local...',
    'tools.downloadPdf': 'Télécharger PDF',
    'tools.saveToLibrary': 'Enregistrer',
    'tools.savedInLibrary': 'Enregistré',
    'tools.chooseLocalPdf': 'Choisir un PDF local',
    'tools.sourcePdf': 'Document PDF source',
  },
  de: {
    'nav.library': 'Startseite',
    'nav.viewer': 'Viewer & Editor',
    'nav.scanner': 'Scanner',
    'nav.organizer': 'Organisieren',
    'nav.tools': 'PDF-Werkzeuge',
    'nav.ocrConvert': 'OCR & Konvertieren',
    'nav.downloads': 'Downloads',
    'header.language': 'Sprache',
    'tools.suiteTitle': 'PDF-Werkzeug-Suite',
    'tools.subtitle': '100% Lokal & ISO-Konform',
    'tools.catCore': 'Basis-PDF',
    'tools.catConvert': 'In PDF umwandeln',
    'tools.catPro': 'Pro & Sicherheit',
    'tools.pageNumbers': 'Seitenzahlen hinzufügen',
    'tools.watermark': 'Wasserzeichen hinzufügen',
    'tools.crop': 'PDF zuschneiden',
    'tools.unlock': 'PDF entsperren',
    'tools.repair': 'PDF reparieren',
    'tools.pdfa': 'PDF zu PDF/A-2b',
    'tools.markdown': 'PDF zu Markdown',
    'tools.wordToPdf': 'Word zu PDF',
    'tools.excelToPdf': 'Excel zu PDF',
    'tools.pptToPdf': 'PowerPoint zu PDF',
    'tools.htmlToPdf': 'HTML zu PDF',
    'tools.forms': 'PDF-Formulare',
    'tools.compare': 'PDF vergleichen',
    'tools.redact': 'Dauerhaft schwärzen',
    'tools.run': 'Ausführen',
    'tools.processing': 'Lokale Verarbeitung...',
    'tools.downloadPdf': 'PDF herunterladen',
    'tools.saveToLibrary': 'In Bibliothek speichern',
    'tools.savedInLibrary': 'Gespeichert',
    'tools.chooseLocalPdf': 'Lokales PDF wählen',
    'tools.sourcePdf': 'Quell-PDF-Dokument',
  },
  pt: {
    'nav.library': 'Início',
    'nav.viewer': 'Visualizador e Editor',
    'nav.scanner': 'Scanner',
    'nav.organizer': 'Organizar',
    'nav.tools': 'Ferramentas PDF',
    'nav.ocrConvert': 'OCR e Converter',
    'nav.downloads': 'Downloads',
    'header.language': 'Idioma',
    'tools.suiteTitle': 'Suíte de Ferramentas PDF',
    'tools.subtitle': '100% Local e Padrão ISO',
    'tools.catCore': 'PDF Essencial',
    'tools.catConvert': 'Converter para PDF',
    'tools.catPro': 'Pro e Segurança',
    'tools.pageNumbers': 'Adicionar Números de Página',
    'tools.watermark': 'Adicionar Marca d’Água',
    'tools.crop': 'Recortar PDF',
    'tools.unlock': 'Desbloquear PDF',
    'tools.repair': 'Reparar PDF',
    'tools.forms': 'Formulários PDF',
    'tools.compare': 'Comparar PDF',
    'tools.redact': 'Tarja Permanente',
    'tools.run': 'Executar',
    'tools.downloadPdf': 'Baixar PDF',
    'tools.saveToLibrary': 'Salvar na Biblioteca',
  },
  ru: {
    'nav.library': 'Главная',
    'nav.viewer': 'Просмотр и Редактор',
    'nav.scanner': 'Сканер',
    'nav.organizer': 'Организация',
    'nav.tools': 'Инструменты PDF',
    'nav.ocrConvert': 'OCR и Конвертер',
    'nav.downloads': 'Загрузки',
    'header.language': 'Язык',
    'tools.suiteTitle': 'Набор инструментов PDF',
    'tools.subtitle': '100% локально и стандарт ISO',
    'tools.catCore': 'Основные PDF',
    'tools.catConvert': 'Конвертировать в PDF',
    'tools.catPro': 'Про и безопасность',
    'tools.pageNumbers': 'Нумерация страниц',
    'tools.watermark': 'Водяной знак',
    'tools.crop': 'Обрезать PDF',
    'tools.unlock': 'Снять защиту PDF',
    'tools.repair': 'Восстановить PDF',
    'tools.pdfa': 'PDF в PDF/A-2b',
    'tools.markdown': 'PDF в Markdown',
    'tools.wordToPdf': 'Word в PDF',
    'tools.excelToPdf': 'Excel в PDF',
    'tools.pptToPdf': 'PowerPoint в PDF',
    'tools.htmlToPdf': 'HTML в PDF',
    'tools.forms': 'PDF Формы',
    'tools.compare': 'Сравнить PDF',
    'tools.redact': 'Полное скрытие данных',
    'tools.run': 'Выполнить',
    'tools.processing': 'Локальная обработка...',
    'tools.downloadPdf': 'Скачать PDF',
    'tools.saveToLibrary': 'Сохранить в библиотеку',
  },
  zh: {
    'nav.library': '主页',
    'nav.viewer': '阅读与编辑',
    'nav.scanner': '扫描仪',
    'nav.organizer': '页面整理',
    'nav.tools': 'PDF 工具',
    'nav.ocrConvert': 'OCR 与转换',
    'nav.downloads': '下载',
    'header.language': '语言',
    'header.searchPlaceholder': '搜索文档...',
    'tools.suiteTitle': 'PDF 工具套件',
    'tools.subtitle': '100% 本地处理 · ISO 标准',
    'tools.filterPlaceholder': '筛选 14 个 PDF 工具...',
    'tools.catCore': '核心 PDF 工具',
    'tools.catConvert': '转换为 PDF',
    'tools.catPro': '专业与安全',
    'tools.pageNumbers': '添加页码',
    'tools.watermark': '添加水印',
    'tools.crop': '裁剪 PDF',
    'tools.unlock': '解锁 PDF',
    'tools.repair': '修复 PDF',
    'tools.pdfa': 'PDF 转 PDF/A-2b',
    'tools.markdown': 'PDF 转 Markdown',
    'tools.wordToPdf': 'Word 转 PDF',
    'tools.excelToPdf': 'Excel 转 PDF',
    'tools.pptToPdf': 'PowerPoint 转 PDF',
    'tools.htmlToPdf': 'HTML 转 PDF',
    'tools.forms': 'PDF 表单',
    'tools.compare': '比较 PDF',
    'tools.redact': '永久涂黑密文',
    'tools.run': '执行',
    'tools.processing': '正在本地处理...',
    'tools.downloadPdf': '下载 PDF',
    'tools.saveToLibrary': '保存到文档库',
    'tools.savedInLibrary': '已保存到文档库',
    'tools.chooseLocalPdf': '选择本地 PDF',
    'tools.sourcePdf': '源 PDF 文档',
  },
  ja: {
    'nav.library': 'ホーム',
    'nav.viewer': 'ビューアー・編集',
    'nav.scanner': 'スキャナー',
    'nav.organizer': 'ページ整理',
    'nav.tools': 'PDF ツール',
    'nav.ocrConvert': 'OCR・変換',
    'nav.downloads': 'ダウンロード',
    'header.language': '言語',
    'tools.suiteTitle': 'PDF ツールスイート',
    'tools.subtitle': '100% ローカル処理・ISO準拠',
    'tools.catCore': '基本 PDF',
    'tools.catConvert': 'PDF へ変換',
    'tools.catPro': 'プロ・セキュリティ',
    'tools.pageNumbers': 'ページ番号を追加',
    'tools.watermark': '透かしを追加',
    'tools.crop': 'PDF をトリミング',
    'tools.unlock': 'PDF ロック解除',
    'tools.repair': 'PDF を修復',
    'tools.pdfa': 'PDF → PDF/A-2b',
    'tools.markdown': 'PDF → Markdown',
    'tools.wordToPdf': 'Word → PDF',
    'tools.excelToPdf': 'Excel → PDF',
    'tools.pptToPdf': 'PowerPoint → PDF',
    'tools.htmlToPdf': 'HTML → PDF',
    'tools.forms': 'PDF フォーム',
    'tools.compare': 'PDF を比較',
    'tools.redact': '完全墨消し',
    'tools.run': '実行',
    'tools.processing': 'ローカル処理中...',
    'tools.downloadPdf': 'PDF をダウンロード',
    'tools.saveToLibrary': 'ライブラリに保存',
    'tools.savedInLibrary': '保存済み',
  },
  ko: {
    'nav.library': '홈',
    'nav.viewer': '뷰어 및 편집기',
    'nav.scanner': '스캐너',
    'nav.organizer': '페이지 정리',
    'nav.tools': 'PDF 도구',
    'nav.ocrConvert': 'OCR 및 변환',
    'nav.downloads': '다운로드',
    'header.language': '언어',
    'tools.suiteTitle': 'PDF 도구 모음',
    'tools.subtitle': '100% 로컬 처리 · ISO 표준',
    'tools.catCore': '핵심 PDF',
    'tools.catConvert': 'PDF로 변환',
    'tools.catPro': '프로 및 보안',
    'tools.pageNumbers': '페이지 번호 추가',
    'tools.watermark': '워터마크 추가',
    'tools.crop': 'PDF 자르기',
    'tools.unlock': 'PDF 잠금 해제',
    'tools.repair': 'PDF 복구',
    'tools.pdfa': 'PDF → PDF/A-2b',
    'tools.markdown': 'PDF → Markdown',
    'tools.wordToPdf': 'Word → PDF',
    'tools.excelToPdf': 'Excel → PDF',
    'tools.pptToPdf': 'PowerPoint → PDF',
    'tools.htmlToPdf': 'HTML → PDF',
    'tools.forms': 'PDF 양식',
    'tools.compare': 'PDF 비교',
    'tools.redact': '영구 마스킹',
    'tools.run': '실행',
    'tools.processing': '로컬 처리 중...',
    'tools.downloadPdf': 'PDF 다운로드',
    'tools.saveToLibrary': '라이브러리에 저장',
    'tools.savedInLibrary': '저장됨',
  },
};

const STORAGE_KEY = 'docflow-ui-lang-v1';
const VALID_CODES = new Set<string>(UI_LANGUAGES.map((l) => l.code));
const listeners = new Set<() => void>();

function detectInitialLang(): UiLanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_CODES.has(saved)) return saved as UiLanguageCode;
  } catch {
    // ignore storage errors
  }
  try {
    const navLang = (navigator.language || 'en').toLowerCase().split('-')[0];
    if (VALID_CODES.has(navLang)) return navLang as UiLanguageCode;
  } catch {
    // ignore
  }
  return 'en';
}

let currentLang: UiLanguageCode = detectInitialLang();

export function getUiLanguageMeta(code: UiLanguageCode = currentLang): UiLanguageMeta {
  return UI_LANGUAGES.find((l) => l.code === code) || UI_LANGUAGES[0];
}

function applyHtmlLangDir(code: UiLanguageCode): void {
  if (typeof document === 'undefined') return;
  const meta = getUiLanguageMeta(code);
  document.documentElement.lang = meta.bcp47;
  document.documentElement.dir = meta.dir;
}

function seedGlossaryForLang(code: UiLanguageCode): void {
  if (code === 'en') return;
  const dict = TRANSLATIONS[code];
  if (!dict) return;
  const pairs: Array<[string, string]> = [];
  for (const key of Object.keys(EN_DICT) as TranslationKey[]) {
    const enVal = EN_DICT[key];
    const trVal = dict[key];
    if (enVal && trVal && trVal !== enVal) {
      pairs.push([enVal, trVal]);
    }
  }
  seedDomTranslationGlossary(code, pairs);
}

export function initI18n(): void {
  currentLang = detectInitialLang();
  applyHtmlLangDir(currentLang);
  if (currentLang !== 'en') {
    seedGlossaryForLang(currentLang);
    applyFullWebsiteTranslation(currentLang);
  }
}

export function setUiLanguage(code: UiLanguageCode): void {
  if (!VALID_CODES.has(code)) return;
  currentLang = code;
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // ignore
  }
  applyHtmlLangDir(code);
  if (code !== 'en') {
    seedGlossaryForLang(code);
  }
  listeners.forEach((fn) => fn());
  applyFullWebsiteTranslation(code);
}

export function translateKey(key: TranslationKey, code: UiLanguageCode = currentLang): string {
  return TRANSLATIONS[code]?.[key] || EN_DICT[key];
}

export function useI18n(): {
  lang: UiLanguageCode;
  meta: UiLanguageMeta;
  dir: 'ltr' | 'rtl';
  isTranslating: boolean;
  setLang: (code: UiLanguageCode) => void;
  t: (key: TranslationKey) => string;
} {
  const [lang, setState] = useState<UiLanguageCode>(currentLang);
  const [isTranslating, setIsTranslating] = useState<boolean>(() => isDomTranslating());

  useEffect(() => {
    const onChange = () => setState(currentLang);
    listeners.add(onChange);
    const unsubStatus = subscribeDomTranslationStatus(setIsTranslating);
    return () => {
      listeners.delete(onChange);
      unsubStatus();
    };
  }, []);

  const meta = getUiLanguageMeta(lang);
  return {
    lang,
    meta,
    dir: meta.dir,
    isTranslating,
    setLang: setUiLanguage,
    t: (key: TranslationKey) => translateKey(key, lang),
  };
}
