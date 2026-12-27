import "./rolldown-runtime-BOZwL7Z0.js";
import { i as require_react, t as require_jsx_dev_runtime } from "./vendor-react-peF8Izb3.js";
import { i as createLucideIcon } from "./logo-123pdfworld-Bzg75FeV.js";
import { d as DocFlowLogo, i as ThemeSelector, r as LanguageSelector } from "./index-B3UCeXLp.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowLeft = createLucideIcon("arrow-left", [["path", {
	d: "m12 19-7-7 7-7",
	key: "1l729n"
}], ["path", {
	d: "M19 12H5",
	key: "x3x0zl"
}]]);
require_react();
var import_jsx_dev_runtime = require_jsx_dev_runtime();
var _jsxFileName = "/app/applet/src/components/LegalPages.tsx";
var LegalPage = ({ page, onNavigate }) => {
	const isPrivacy = page === "privacy-policy";
	const isTerms = page === "terms-and-conditions";
	const isSupport = page === "support";
	const isAbout = page === "about";
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "min-h-screen docflow-blueprint-bg text-slate-900 dark:text-[#f8fafc] flex flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("header", {
			className: "sticky top-0 z-20 bg-white/85 dark:bg-[#0b1120]/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/[0.08]",
			children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "max-w-5xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
					href: "/",
					onClick: (e) => {
						e.preventDefault();
						onNavigate(null);
					},
					className: "inline-flex items-center",
					children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DocFlowLogo, {
						size: "md",
						tone: "auto"
					}, void 0, false, {
						fileName: _jsxFileName,
						lineNumber: 32,
						columnNumber: 13
					}, void 0)
				}, void 0, false, {
					fileName: _jsxFileName,
					lineNumber: 24,
					columnNumber: 11
				}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("nav", {
					className: "flex flex-wrap items-center gap-2",
					"aria-label": "Company and legal navigation",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
							href: "/support",
							onClick: (e) => {
								e.preventDefault();
								onNavigate("support");
							},
							"aria-current": isSupport ? "page" : void 0,
							className: `btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${isSupport ? "border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]" : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]"}`,
							children: "Support"
						}, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 36,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
							href: "/about",
							onClick: (e) => {
								e.preventDefault();
								onNavigate("about");
							},
							"aria-current": isAbout ? "page" : void 0,
							className: `btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${isAbout ? "border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]" : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]"}`,
							children: "About & Team"
						}, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 51,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
							href: "/privacy",
							onClick: (e) => {
								e.preventDefault();
								onNavigate("privacy-policy");
							},
							"aria-current": isPrivacy ? "page" : void 0,
							className: `btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${isPrivacy ? "border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]" : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]"}`,
							children: "Privacy Policy"
						}, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 66,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
							href: "/terms",
							onClick: (e) => {
								e.preventDefault();
								onNavigate("terms-and-conditions");
							},
							"aria-current": isTerms ? "page" : void 0,
							className: `btn-3d px-3.5 py-2 rounded-[10px] text-xs font-semibold border transition-colors ${isTerms ? "border-blue-200 text-blue-700 bg-blue-50 dark:border-white/15 dark:text-white dark:bg-[#182849]" : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.05]"}`,
							children: "Terms & Conditions"
						}, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 81,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LanguageSelector, { compact: true }, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 96,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ThemeSelector, { compact: true }, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 97,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
							href: "/",
							onClick: (e) => {
								e.preventDefault();
								onNavigate(null);
							},
							className: "btn-3d btn-3d-prominent inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-bold text-white bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 shadow-[0_4px_16px_rgba(37,99,235,0.3)] hover:from-blue-500 hover:to-blue-700 transition-all",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ArrowLeft, { className: "w-3.5 h-3.5" }, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 106,
								columnNumber: 15
							}, void 0), "Back to 123PDFWORLD"]
						}, void 0, true, {
							fileName: _jsxFileName,
							lineNumber: 98,
							columnNumber: 13
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName,
					lineNumber: 35,
					columnNumber: 11
				}, void 0)]
			}, void 0, true, {
				fileName: _jsxFileName,
				lineNumber: 23,
				columnNumber: 9
			}, void 0)
		}, void 0, false, {
			fileName: _jsxFileName,
			lineNumber: 22,
			columnNumber: 7
		}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("main", {
			className: "flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12",
			children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("article", {
				className: "bg-white text-slate-900 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xl dark:shadow-2xl p-6 sm:p-12 space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "border-b border-slate-200 pb-5 space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "font-mono text-xs font-semibold uppercase tracking-[0.12em] text-blue-600",
								children: isSupport ? "Customer Support & Help Center" : isAbout ? "Developer Information & Company Profile" : "Legal Documentation"
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 116,
								columnNumber: 13
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h1", {
								className: "font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight",
								children: isSupport ? "123PDFWORLD Support" : isAbout ? "About VIKSHIT BHARAT TECHNOLOGIES" : isPrivacy ? "Privacy Policy" : "Terms & Conditions"
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 123,
								columnNumber: 13
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500",
								children: isSupport ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
										className: "text-slate-900",
										children: "Developer:"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 136,
										columnNumber: 21
									}, void 0), " VIKSHIT BHARAT TECHNOLOGIES"] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 135,
										columnNumber: 19
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
										className: "text-slate-900",
										children: "Support Email:"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 139,
										columnNumber: 21
									}, void 0), " ceo@123pdfworld.com"] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 138,
										columnNumber: 19
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
										className: "text-slate-900",
										children: "Response Time:"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 142,
										columnNumber: 21
									}, void 0), " Within 1–2 business days"] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 141,
										columnNumber: 19
									}, void 0)
								] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 134,
									columnNumber: 17
								}, void 0) : isAbout ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
										className: "text-slate-900",
										children: "Developer:"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 148,
										columnNumber: 21
									}, void 0), " VIKSHIT BHARAT TECHNOLOGIES"] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 147,
										columnNumber: 19
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
										className: "text-slate-900",
										children: "Founded:"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 151,
										columnNumber: 21
									}, void 0), " 2026 · Individual (Proprietorship)"] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 150,
										columnNumber: 19
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
										className: "text-slate-900",
										children: "Headquarters:"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 154,
										columnNumber: 21
									}, void 0), " Hyderabad, Telangana, India"] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 153,
										columnNumber: 19
									}, void 0)
								] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 146,
									columnNumber: 17
								}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
									className: "text-slate-900",
									children: "Effective Date:"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 160,
									columnNumber: 21
								}, void 0), " December 5, 2026"] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 159,
									columnNumber: 19
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
									className: "text-slate-900",
									children: "Last Updated:"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 163,
									columnNumber: 21
								}, void 0), " December 26, 2026"] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 162,
									columnNumber: 19
								}, void 0)] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 158,
									columnNumber: 17
								}, void 0)
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 132,
								columnNumber: 13
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 115,
						columnNumber: 11
					}, void 0),
					(isPrivacy || isTerms) && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "rounded-2xl bg-blue-50/70 border border-blue-200 p-4 text-xs sm:text-sm text-slate-700 leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Operator Details:" }, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 172,
								columnNumber: 15
							}, void 0),
							" ",
							isPrivacy ? "This policy applies to " : "These Terms & Conditions apply to ",
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD" }, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 176,
								columnNumber: 15
							}, void 0),
							" (",
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
								href: "https://123pdfworld.com/",
								className: "text-[#2563EB] underline underline-offset-2",
								children: "https://123pdfworld.com"
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 177,
								columnNumber: 15
							}, void 0),
							") and our Android™ mobile game ",
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Asta Chamma / JiggyBoard" }, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 183,
								columnNumber: 52
							}, void 0),
							" (",
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
								className: "font-mono text-xs bg-white/80 rounded px-1",
								children: "com.aistudio.jiggyboard.svsiwn"
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 184,
								columnNumber: 15
							}, void 0),
							"), operated by ",
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "VIKSHIT BHARAT TECHNOLOGIES" }, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 185,
								columnNumber: 30
							}, void 0),
							" (123pdfworld.com), HIG 11 & 12, Tanesha Nagar, Manikonda, Hyderabad - 500089, Telangana, India. Contact:",
							" ",
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
								href: "mailto:ceo@123pdfworld.com",
								className: "text-[#2563EB] underline underline-offset-2",
								children: "ceo@123pdfworld.com"
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 186,
								columnNumber: 15
							}, void 0),
							"."
						]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 171,
						columnNumber: 13
					}, void 0),
					isSupport ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "space-y-6 text-sm text-slate-700 leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
								"Welcome to the official Support & Help Center for ",
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD" }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 199,
									columnNumber: 71
								}, void 0),
								" (Web Studio, Google Drive™ integration, Windows Desktop Reader, Google Chrome™ Offline Extension, and Android™ Reader)."
							] }, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 198,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
											className: "font-display text-base font-bold text-slate-900",
											children: "Direct Email Support"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 204,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
											className: "text-xs sm:text-sm text-slate-600",
											children: "For technical support, bug reports, Google Drive™ questions, or account/data inquiries, email:"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 205,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "mailto:ceo@123pdfworld.com?subject=123PDFWORLD%20Support%20Request",
											className: "text-[#2563EB] font-semibold underline underline-offset-2",
											children: "ceo@123pdfworld.com"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 209,
											columnNumber: 21
										}, void 0) }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 208,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
											className: "text-xs text-slate-500",
											children: "Mon–Sat, 9:30 AM – 6:30 PM IST. Replies within 1–2 business days."
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 213,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 203,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
										className: "font-display text-base font-bold text-slate-900",
										children: "Developer Office"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 216,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
										className: "text-xs sm:text-sm text-slate-600",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "VIKSHIT BHARAT TECHNOLOGIES" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 218,
												columnNumber: 21
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("br", {}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 219,
												columnNumber: 21
											}, void 0),
											"HIG 11 & 12, Tanesha Nagar, Manikonda, Hyderabad – 500089, Telangana, India."
										]
									}, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 217,
										columnNumber: 19
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 215,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 202,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "1. Google Drive™ Integration Guide"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 226,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ol", {
									className: "list-decimal pl-5 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											"Right-click any PDF in Google Drive™ and select ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Open with → 123PDFWORLD" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 228,
												columnNumber: 77
											}, void 0),
											", or sign in inside 123PDFWORLD to sync your files."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 228,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											"Approve the per-file permission (",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "drive.file"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 229,
												columnNumber: 56
											}, void 0),
											") so 123PDFWORLD only accesses PDFs you explicitly open or save in ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "My Drive / DocFlow"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 229,
												columnNumber: 202
											}, void 0),
											"."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 229,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: "Save edits back to Google Drive™ or download locally anytime." }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 230,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 227,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 225,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "2. Troubleshooting & FAQs"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 235,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
									className: "list-disc pl-5 space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Disconnect Google Drive™:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 238,
												columnNumber: 21
											}, void 0),
											" Click ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("em", { children: "Sign out" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 238,
												columnNumber: 76
											}, void 0),
											" in the app header or revoke permissions anytime at",
											" ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
												href: "https://myaccount.google.com/permissions",
												target: "_blank",
												rel: "noopener noreferrer",
												className: "text-[#2563EB] underline underline-offset-2",
												children: "myaccount.google.com/permissions"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 239,
												columnNumber: 21
											}, void 0),
											"."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 237,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Sign-in popup blocked:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 245,
												columnNumber: 21
											}, void 0),
											" Allow popups for ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "https://123pdfworld.com"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 245,
												columnNumber: 78
											}, void 0),
											" in your browser address bar and retry."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 244,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Offline OCR & Conversion:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 248,
											columnNumber: 21
										}, void 0), " Use the Convert tab for 100% local OCR in English and all 22 official Indian languages, plus export to Word, Excel, PowerPoint, and images."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 247,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "USB DSC Token Signing (Windows):" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 251,
											columnNumber: 21
										}, void 0), " Use the standalone 123PDFWORLD-READER desktop app with your token’s Windows CSP/minidriver installed; your private key never leaves the token."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 250,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 236,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 234,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
								className: "text-xs text-slate-500 pt-2 border-t border-slate-200",
								children: "Google Drive™, Google Workspace™, Google Workspace Marketplace™, Google Docs™, Google Chrome™, Google Play™, and Android™ are trademarks of Google LLC. 123PDFWORLD is independently developed by VIKSHIT BHARAT TECHNOLOGIES and is not affiliated with or endorsed by Google LLC."
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 256,
								columnNumber: 15
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 197,
						columnNumber: 13
					}, void 0) : isAbout ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "space-y-6 text-sm text-slate-700 leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "rounded-2xl bg-blue-50/70 border border-blue-200 p-4 text-slate-800",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "VIKSHIT BHARAT TECHNOLOGIES" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 263,
										columnNumber: 17
									}, void 0),
									" (operating ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD / DocFlow PDF" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 263,
										columnNumber: 73
									}, void 0),
									" at",
									" ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "https://123pdfworld.com/",
										className: "text-[#2563EB] underline underline-offset-2",
										children: "123pdfworld.com"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 264,
										columnNumber: 17
									}, void 0),
									" ",
									"and ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
										className: "font-mono text-xs bg-white/80 rounded px-1",
										children: "docflowpdf.online"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 267,
										columnNumber: 21
									}, void 0),
									") is an independent, founder-led software venture founded in ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "2026" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 267,
										columnNumber: 167
									}, void 0),
									" in Hyderabad, India (Individual Proprietorship). We build privacy-first, offline-capable PDF productivity software, Indic-language OCR & Read Aloud tools, Chrome extensions, and Android apps."
								]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 262,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								id: "team",
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "1. Founding Team & Leadership"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 271,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "rounded-2xl border-2 border-slate-900 bg-slate-50/60 p-5 space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: "flex items-center gap-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "w-14 h-14 rounded-xl bg-slate-900 text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0",
													children: "GSR"
												}, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 275,
													columnNumber: 23
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
														className: "font-display text-lg font-extrabold text-slate-900",
														children: "Gunturu Srinivasa Reddy"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 279,
														columnNumber: 25
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
														className: "text-xs font-mono font-bold text-blue-600",
														children: "Founder & Lead Developer (Sole Founder)"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 282,
														columnNumber: 25
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
														className: "text-xs text-slate-500 mt-0.5",
														children: "Hyderabad, Telangana, India · Executive MBA, VALAR Institute (2026)"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 285,
														columnNumber: 25
													}, void 0)
												] }, void 0, true, {
													fileName: _jsxFileName,
													lineNumber: 278,
													columnNumber: 23
												}, void 0)]
											}, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 274,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
														href: "https://www.linkedin.com/in/gsreddyoffl1/",
														target: "_blank",
														rel: "noopener noreferrer",
														className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors",
														children: "LinkedIn &nearr;"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 291,
														columnNumber: 23
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
														href: "https://github.com/sreenu8389-max",
														target: "_blank",
														rel: "noopener noreferrer",
														className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-colors",
														children: "GitHub &nearr;"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 299,
														columnNumber: 23
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
														href: "mailto:ceo@123pdfworld.com",
														className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-colors",
														children: "Email"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 307,
														columnNumber: 23
													}, void 0)
												]
											}, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 290,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 273,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Gunturu Srinivasa Reddy" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 317,
												columnNumber: 21
											}, void 0),
											" is a Hyderabad-based finance executive and independent software builder behind ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD / DocFlow PDF" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 317,
												columnNumber: 141
											}, void 0),
											". He currently serves as ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Finance Director at Mahila Abhivruddhi Society (APMAS)" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 317,
												columnNumber: 208
											}, void 0),
											" in Hyderabad, bringing deep domain expertise in enterprise finance, compliance, and document-heavy institutional workflows. He holds an ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Executive MBA in Strategic Leadership from VALAR Institute (2026)" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 317,
												columnNumber: 416
											}, void 0),
											"."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 316,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
											"Combining his operational background with modern cloud and AI tooling — including ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Google Cloud Platform, Google AI Studio, Firebase, and Android Studio" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 320,
												columnNumber: 109
											}, void 0),
											" — he solely builds and maintains the 123PDFWORLD web studio, Chrome extension, Windows/Linux offline readers, and Android apps designed for privacy-first local processing and accessibility across ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "40+ Indic and world languages" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 320,
												columnNumber: 398
											}, void 0),
											"."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 319,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 text-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "rounded-xl bg-white border border-slate-200 p-3",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-mono uppercase text-[10px] text-slate-500 mb-1",
														children: "Executive Role"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 325,
														columnNumber: 23
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-semibold text-slate-900",
														children: "Finance Director, APMAS (Hyderabad)"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 326,
														columnNumber: 23
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName,
													lineNumber: 324,
													columnNumber: 21
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "rounded-xl bg-white border border-slate-200 p-3",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-mono uppercase text-[10px] text-slate-500 mb-1",
														children: "Education"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 329,
														columnNumber: 23
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-semibold text-slate-900",
														children: "Executive MBA, VALAR Institute (2026)"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 330,
														columnNumber: 23
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName,
													lineNumber: 328,
													columnNumber: 21
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "rounded-xl bg-white border border-slate-200 p-3",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-mono uppercase text-[10px] text-slate-500 mb-1",
														children: "Entity & Roles"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 333,
														columnNumber: 23
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-semibold text-slate-900",
														children: "Solo-Founded Proprietorship (Est. 2026)"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 334,
														columnNumber: 23
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName,
													lineNumber: 332,
													columnNumber: 21
												}, void 0)
											]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 323,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 272,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 270,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "2. Our Mission"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 341,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "We believe everyday PDF editing, scanning, signing, OCR, and voice reading should be fast, private, and accessible offline without uploading sensitive files to third-party servers. Our local-first architecture brings full document tools and Indic-language accessibility directly to users’ devices." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 342,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 340,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "3. Competitive Advantages & Product Firsts"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 348,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display font-bold text-slate-900",
												children: "100% Zero-Upload Local Engine"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 351,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-slate-600",
												children: "Editing, signing, OCR, compression, and Office conversion execute inside local device memory via WebAssembly—free, with zero server uploads or daily paywalls."
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 352,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 350,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display font-bold text-slate-900",
												children: "Single-Window Merge, Move-to-Page & Compress"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 357,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-slate-600",
												children: "Merge PDFs, jump/move pages straight to an exact target page number, reorder, split, and run cancellable low-memory compression in one continuous window."
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 358,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 356,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display font-bold text-slate-900",
												children: "3D Flipbook Mode + Indic OCR & Read Aloud"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 363,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-slate-600",
												children: "Interactive two-page 3D Flipbook reading combined with offline OCR and Read Aloud / Audiobook playback across English and 22 official Indian languages (40+ languages accessible)."
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 364,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 362,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display font-bold text-slate-900",
												children: "USB DSC Tokens, Direct Save & Local PC Fonts"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 369,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-slate-600",
												children: "Native X.509 & USB DSC hardware token signing (keys never leave the token), Chrome/Edge direct in-place save, local PC font access, and live camera/flatbed scanning."
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 370,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 368,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display font-bold text-slate-900",
												children: "Client-Side Preflight, Print-Ready & Batch ZIP"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 375,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-slate-600",
												children: "Built-in PDF Preflight audit (XFA, DRM, fonts, color spaces), Print-Ready PDF preparation, fillable AcroForm design, and sequential Batch Processing with ZIP export."
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 376,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 374,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display font-bold text-slate-900",
												children: "Cross-Platform Offline + BOSS Linux Air-Gap"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 381,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-slate-600",
												children: "Unified Web PWA, Chrome Extension, Windows, Android, and GPG-signed Linux / BOSS Linux zero-outbound air-gap packages built for institutional and enterprise compliance."
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 382,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 380,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 349,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 347,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "4. Products Built by VIKSHIT BHARAT TECHNOLOGIES"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 390,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
									className: "list-disc pl-5 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD / DocFlow PDF Web Studio:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 392,
											columnNumber: 23
										}, void 0), " Browser-based PDF editor, fillable form builder, scanner, organizer, compressor, OCR, voice reader, and Office converter with optional Google Drive™ integration."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 392,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD-READER (Windows & Linux):" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 393,
											columnNumber: 23
										}, void 0), " Offline desktop reader with 500% HiDPI zoom, offline OCR & Read Aloud, 128-bit encryption, BOSS Linux air-gap support, and USB DSC hardware token signing."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 393,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD for Google Chrome™:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 394,
											columnNumber: 23
										}, void 0), " Offline PDF reader extension for Google Chrome™."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 394,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Mobile Apps for Android™:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 395,
												columnNumber: 23
											}, void 0),
											" 123PDFWORLD Android™ Reader and our traditional board game ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Asta Chamma" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 395,
												columnNumber: 137
											}, void 0),
											" on Google Play."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 395,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 391,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 389,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "5. Company Details & Official Contact"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 400,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
									className: "list-disc pl-5 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Entity / Publisher:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 402,
											columnNumber: 23
										}, void 0), " VIKSHIT BHARAT TECHNOLOGIES (Individual Proprietorship, Founded 2026)"] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 402,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Sole Founder & Lead Developer:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 403,
											columnNumber: 23
										}, void 0), " Gunturu Srinivasa Reddy"] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 403,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "LinkedIn:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 404,
												columnNumber: 23
											}, void 0),
											" ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
												href: "https://www.linkedin.com/in/gsreddyoffl1/",
												target: "_blank",
												rel: "noopener noreferrer",
												className: "text-[#2563EB] underline underline-offset-2",
												children: "linkedin.com/in/gsreddyoffl1"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 404,
												columnNumber: 50
											}, void 0)
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 404,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "GitHub:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 405,
												columnNumber: 23
											}, void 0),
											" ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
												href: "https://github.com/sreenu8389-max",
												target: "_blank",
												rel: "noopener noreferrer",
												className: "text-[#2563EB] underline underline-offset-2",
												children: "github.com/sreenu8389-max"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 405,
												columnNumber: 48
											}, void 0)
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 405,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Email:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 406,
												columnNumber: 23
											}, void 0),
											" ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
												href: "mailto:ceo@123pdfworld.com",
												className: "text-[#2563EB] underline underline-offset-2",
												children: "ceo@123pdfworld.com"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 406,
												columnNumber: 47
											}, void 0)
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 406,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Office Address:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 407,
											columnNumber: 23
										}, void 0), " HIG 11 & 12, Tanesha Nagar, Manikonda, Hyderabad – 500089, Telangana, India"] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 407,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 401,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 399,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
								className: "text-xs text-slate-500 pt-2 border-t border-slate-200",
								children: "Google Cloud™, Google Drive™, Google Workspace™, Google Chrome™, Firebase™, Google Play™, and Android™ are trademarks of Google LLC. VIKSHIT BHARAT TECHNOLOGIES and 123PDFWORLD are independent and are not affiliated with or endorsed by Google LLC."
							}, void 0, false, {
								fileName: _jsxFileName,
								lineNumber: 411,
								columnNumber: 15
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 261,
						columnNumber: 13
					}, void 0) : isPrivacy ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "space-y-6 text-sm text-slate-700 leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "1. Introduction & Scope"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 418,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 420,
										columnNumber: 19
									}, void 0),
									" (",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "https://123pdfworld.com/",
										className: "text-[#2563EB] underline underline-offset-2",
										children: "https://123pdfworld.com"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 420,
										columnNumber: 49
									}, void 0),
									") is a privacy-first PDF editor, document scanner, organizer, OCR engine, voice reader, and format converter. This Privacy Policy also applies to our Android mobile game ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "JiggyBoard" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 420,
										columnNumber: 337
									}, void 0),
									" (",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
										className: "font-mono text-xs bg-slate-100 rounded px-1",
										children: "com.aistudio.jiggyboard.svsiwn"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 420,
										columnNumber: 366
									}, void 0),
									") published on Google Play. Most PDF tools and game features run entirely on your device without an account or server uploads. This Privacy Policy details what information and Google user data our apps collect or access, how third-party ads (Google AdSense and Google AdMob) operate, how data is protected and retained, and how you can delete it or opt out anytime."
								] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 419,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 417,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "2. Information We Collect & Access"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 425,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
									className: "list-disc pl-5 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Local Documents & Images (Not Uploaded to Our Servers):" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 428,
												columnNumber: 21
											}, void 0),
											" PDFs, scanned photos, annotations, and signatures opened or created in 123PDFWORLD are processed locally in your browser or offline reader and cached locally in ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5",
												children: "IndexedDB"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 428,
												columnNumber: 259
											}, void 0),
											"."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 427,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Optional Google Account Profile Data:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 431,
											columnNumber: 21
										}, void 0), " Only when you voluntarily sign in with Google, we receive your full name, primary email address, profile photo URL, and Google Account UID."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 430,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Optional Google Drive Files:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 434,
												columnNumber: 21
											}, void 0),
											" Only when you connect Google Drive, 123PDFWORLD accesses PDFs and ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5",
												children: "docflow-workspace.json"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 434,
												columnNumber: 133
											}, void 0),
											" strictly inside your personal ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5",
												children: "My Drive / DocFlow"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 434,
												columnNumber: 264
											}, void 0),
											" folder."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 433,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Public PDF URL Imports:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 437,
												columnNumber: 21
											}, void 0),
											" Importing a public PDF URL sends the URL to ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5",
												children: "/api/proxy-pdf"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 437,
												columnNumber: 106
											}, void 0),
											" solely to stream the file back to your browser in transient memory with zero permanent storage."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 436,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Preferences & Infrastructure Logs:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 440,
												columnNumber: 21
											}, void 0),
											" Non-sensitive UI preferences (device label, OCR/voice settings, optional “Keep me logged in” toggle) are stored locally in ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5",
												children: "localStorage"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 440,
												columnNumber: 212
											}, void 0),
											". Standard Google Cloud / Firebase Hosting HTTP logs are recorded automatically for uptime and security."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 439,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 426,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 424,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
										className: "font-display text-lg font-bold text-slate-900",
										children: "3. Google User Data & OAuth Permissions (Scopes)"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 446,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "When you choose to connect Google Drive, 123PDFWORLD requests only the minimum least-privilege OAuth 2.0 scopes required:" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 447,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "overflow-x-auto rounded-xl border border-slate-200",
										children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("table", {
											className: "w-full text-left text-xs sm:text-sm border-collapse",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("thead", {
												className: "bg-slate-50 text-slate-900",
												children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("th", {
														className: "p-3 border-b border-slate-200 font-semibold",
														children: "OAuth Scope"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 454,
														columnNumber: 25
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("th", {
														className: "p-3 border-b border-slate-200 font-semibold",
														children: "Data Accessed"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 455,
														columnNumber: 25
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("th", {
														className: "p-3 border-b border-slate-200 font-semibold",
														children: "Purpose"
													}, void 0, false, {
														fileName: _jsxFileName,
														lineNumber: 456,
														columnNumber: 25
													}, void 0)
												] }, void 0, true, {
													fileName: _jsxFileName,
													lineNumber: 453,
													columnNumber: 23
												}, void 0)
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 452,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("tbody", {
												className: "divide-y divide-slate-200",
												children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3 font-mono text-xs",
															children: "openid"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 461,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Google Account UID"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 462,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Authenticates your sign-in session securely."
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 463,
															columnNumber: 25
														}, void 0)
													] }, void 0, true, {
														fileName: _jsxFileName,
														lineNumber: 460,
														columnNumber: 23
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3 font-mono text-xs break-all",
															children: "https://www.googleapis.com/auth/userinfo.email"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 466,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Primary Google email address"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 467,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Shows which account is connected and optionally acts as a local non-secret login hint if “Keep me logged in” is enabled."
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 468,
															columnNumber: 25
														}, void 0)
													] }, void 0, true, {
														fileName: _jsxFileName,
														lineNumber: 465,
														columnNumber: 23
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3 font-mono text-xs break-all",
															children: "https://www.googleapis.com/auth/userinfo.profile"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 471,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Display name & avatar URL"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 472,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Displays your name and profile photo in the workspace header."
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 473,
															columnNumber: 25
														}, void 0)
													] }, void 0, true, {
														fileName: _jsxFileName,
														lineNumber: 470,
														columnNumber: 23
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3 font-mono text-xs break-all",
															children: "https://www.googleapis.com/auth/drive.file"
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 476,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: [
																"Per-file access only to files/folders created or opened by 123PDFWORLD (",
																/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
																	className: "font-mono text-xs bg-slate-100 rounded px-1",
																	children: "My Drive / DocFlow"
																}, void 0, false, {
																	fileName: _jsxFileName,
																	lineNumber: 477,
																	columnNumber: 117
																}, void 0),
																")"
															]
														}, void 0, true, {
															fileName: _jsxFileName,
															lineNumber: 477,
															columnNumber: 25
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("td", {
															className: "p-3",
															children: "Saves and syncs your PDFs and workspace index across devices, and runs optional user-initiated Google Docs OCR (deleting the temporary Doc immediately afterward)."
														}, void 0, false, {
															fileName: _jsxFileName,
															lineNumber: 478,
															columnNumber: 25
														}, void 0)
													] }, void 0, true, {
														fileName: _jsxFileName,
														lineNumber: 475,
														columnNumber: 23
													}, void 0)
												]
											}, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 459,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 451,
											columnNumber: 19
										}, void 0)
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 450,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Strict Scope Boundary:" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 484,
										columnNumber: 19
									}, void 0), " 123PDFWORLD cannot list, read, modify, or delete any other files in your Google Drive, and never accesses Gmail, Calendar, Contacts, or Photos."] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 483,
										columnNumber: 17
									}, void 0)
								]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 445,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
										className: "font-display text-lg font-bold text-slate-900",
										children: "4. Google API Services User Data Policy — Limited Use Disclosure"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 489,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "rounded-xl bg-blue-50 border border-blue-200 p-4 text-slate-800",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Affirmative Compliance Statement:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 491,
												columnNumber: 19
											}, void 0),
											" 123PDFWORLD’s use and transfer to any other app of information received from Google APIs will adhere to the",
											" ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
												href: "https://developers.google.com/terms/api-services-user-data-policy",
												target: "_blank",
												rel: "noopener noreferrer",
												className: "text-[#2563EB] underline underline-offset-2 font-medium",
												children: "Google API Services User Data Policy"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 492,
												columnNumber: 19
											}, void 0),
											", including the Limited Use requirements."
										]
									}, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 490,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
										className: "list-disc pl-5 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: "Google user data is used exclusively to provide user-facing PDF sync, authentication, and optional OCR features." }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 503,
												columnNumber: 19
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
												"We ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "never" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 504,
													columnNumber: 26
												}, void 0),
												" use Google user data or PDF contents to serve, target, or personalize advertisements."
											] }, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 504,
												columnNumber: 19
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
												"We ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "never" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 505,
													columnNumber: 26
												}, void 0),
												" use Google Workspace / Drive API data or user PDFs to develop, improve, or train generalized AI/ML models."
											] }, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 505,
												columnNumber: 19
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
												"We ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "never" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 506,
													columnNumber: 26
												}, void 0),
												" sell, rent, or transfer Google user data to third parties, and our team does not read your Google Drive files."
											] }, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 506,
												columnNumber: 19
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 502,
										columnNumber: 17
									}, void 0)
								]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 488,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "5. How We Use Your Data"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 511,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "We use data strictly to deliver local PDF editing, scanning, signing, OCR, voice reading, and format conversion (Word, Excel, PowerPoint, and PNG/JPG/WebP/SVG images), synchronize your selected PDFs with your own Google Drive when signed in, honor your “Keep me logged in” preference, and maintain HTTPS security and reliability." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 512,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 510,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "6. Data Sharing, Transfer & Disclosure"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 518,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "We do not sell or share personal data or Google user data with marketers, advertisers, or data brokers. When you connect Google Drive, your browser communicates directly with Google’s official APIs over HTTPS/TLS—never through a 123PDFWORLD server database. Google AdSense operates solely on standard web cookies on the main workspace and has zero access to your local PDFs, OAuth tokens, or Google Drive files." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 519,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 517,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "7. Data Storage, Protection & Security Mechanisms"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 525,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
									className: "list-disc pl-5 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "HTTPS / TLS Encryption:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 527,
											columnNumber: 23
										}, void 0), " All web and Google API traffic is encrypted in transit with HSTS and strict browser security headers."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 527,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Strictly In-Memory OAuth Tokens:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 528,
												columnNumber: 23
											}, void 0),
											" Google Drive access tokens stay exclusively in volatile browser memory (never written to ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "localStorage"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 528,
												columnNumber: 162
											}, void 0),
											", ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "sessionStorage"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 528,
												columnNumber: 245
											}, void 0),
											", cookies, or databases) and clear on sign-out or tab close."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 528,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Zero Server-Side PDF Database:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 529,
											columnNumber: 23
										}, void 0), " We do not store your PDFs, signatures, X.509 private keys, or Google Drive credentials on our servers."] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 529,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Explicit Drive Confirmations & Local Bridges:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 530,
												columnNumber: 23
											}, void 0),
											" We always ask for confirmation before overwriting or deleting Drive files. Optional USB DSC token and hardware scanner bridges communicate strictly on ",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "127.0.0.1"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 530,
												columnNumber: 241
											}, void 0),
											"."
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 530,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 526,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 524,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
										className: "font-display text-lg font-bold text-slate-900",
										children: "8. Data Retention & Deletion Policy"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 535,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										"Google OAuth access tokens expire after your active session (up to 60 minutes) and purge immediately on Sign Out. Google profile metadata clears on Sign Out. Synced PDFs stay in your personal Google Drive until you delete them. Local ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "IndexedDB"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 537,
											columnNumber: 253
										}, void 0),
										" files stay on your device until you delete them or clear browser site data for ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "123pdfworld.com"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 537,
											columnNumber: 411
										}, void 0),
										"."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 536,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										"You can delete individual files in-app, click ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("em", { children: "Sign out" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 540,
											columnNumber: 65
										}, void 0),
										", clear browser site data, revoke Google access anytime at",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "https://myaccount.google.com/permissions",
											target: "_blank",
											rel: "noopener noreferrer",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "myaccount.google.com/permissions"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 541,
											columnNumber: 19
										}, void 0),
										", or email",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "mailto:ceo@123pdfworld.com",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "ceo@123pdfworld.com"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 550,
											columnNumber: 19
										}, void 0),
										" ",
										"for privacy or deletion assistance (we respond within 7 business days)."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 539,
										columnNumber: 17
									}, void 0)
								]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 534,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
										className: "font-display text-lg font-bold text-slate-900",
										children: "9. Cookies, AdSense & Asta Chamma / JiggyBoard (Multiplayer, Subscriptions, AdMob & Data Safety)"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 558,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										"123PDFWORLD uses IndexedDB, PWA Cache Storage, and ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1.5 py-0.5",
											children: "localStorage"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 560,
											columnNumber: 70
										}, void 0),
										" for offline functionality and sign-in preferences. To keep 123PDFWORLD free, Google AdSense displays advertisements when online using advertising cookies strictly isolated from Google Drive data."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 559,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: [
											"Asta Chamma / JiggyBoard (",
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
												className: "font-mono text-xs bg-slate-100 rounded px-1",
												children: "com.aistudio.jiggyboard.svsiwn"
											}, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 563,
												columnNumber: 53
											}, void 0),
											") — Offline Play, Optional Online Multiplayer & Live Voice Chat:"
										] }, void 0, true, {
											fileName: _jsxFileName,
											lineNumber: 563,
											columnNumber: 19
										}, void 0),
										" You can play offline without signing in; local preferences are stored on-device via Android Jetpack DataStore. If you choose optional Google Sign-In for Online Multiplayer, Leaderboards, or Friends, Firebase Authentication receives your Firebase UID, display name, and email address, and Cloud Firestore stores your online profile stats, friend list, match invites, active room state (including 60-second disconnect countdowns and 2×2 Fair Bot takeover), and in-match emoji reactions over HTTPS/TLS. Optional in-match live voice chat (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "RECORD_AUDIO"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 563,
											columnNumber: 777
										}, void 0),
										") transmits short live audio ephemerally inside the active room, can be muted anytime, and is never permanently archived or used for ads. See our dedicated",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "/astachamma/privacy-policy",
											className: "text-[#2563EB] underline underline-offset-2 font-medium",
											children: "Asta Chamma Privacy Policy & Subscription Terms"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 564,
											columnNumber: 19
										}, void 0),
										"."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 562,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Asta Chamma Premium Subscriptions & Google Play Billing:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 570,
											columnNumber: 19
										}, void 0),
										" Optional auto-renewing Monthly (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "asta_chamma_premium_monthly"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 570,
											columnNumber: 129
										}, void 0),
										") and Yearly (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "asta_chamma_premium_yearly"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 570,
											columnNumber: 239
										}, void 0),
										") subscriptions include a 7-day free trial for eligible new subscribers and unlock ad-free play, Trident Bull Rider, interactive 3D coin packs, matching 3D themed boards, and early access to upcoming Premium modes (Hard Level / Pedda Asta Chamma). All billing, trials, renewals, and refunds are processed exclusively by ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Google Play Billing" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 570,
											columnNumber: 654
										}, void 0),
										"; we never receive or store payment card, UPI, or bank details. Subscriptions auto-renew unless cancelled at least 24 hours before the trial or current period ends in ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("em", { children: "Google Play Store → Payments & subscriptions → Subscriptions → Asta Chamma" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 570,
											columnNumber: 857
										}, void 0),
										"."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 569,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Google AdMob (Free Tier Only) & Account Deletion:" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 573,
											columnNumber: 19
										}, void 0),
										" Free-tier players see ads via the ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Google Mobile Ads (AdMob) SDK" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 573,
											columnNumber: 124
										}, void 0),
										" (publisher ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "pub-6143720767085940"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 573,
											columnNumber: 182
										}, void 0),
										", verified at",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "/app-ads.txt",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "123pdfworld.com/app-ads.txt"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 574,
											columnNumber: 19
										}, void 0),
										"); active Premium subscribers play ad-free. AdMob may collect Android Advertising ID (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "AD_ID"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 577,
											columnNumber: 105
										}, void 0),
										"), approximate IP-derived location, ad interactions, and crash/diagnostic telemetry. Request permanent online account & Firestore deletion anytime via",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "/astachamma/privacy-policy#account-deletion",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "123pdfworld.com/astachamma/privacy-policy#account-deletion"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 578,
											columnNumber: 19
										}, void 0),
										" ",
										"or",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "mailto:ceo@123pdfworld.com",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "ceo@123pdfworld.com"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 582,
											columnNumber: 19
										}, void 0),
										"."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 572,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										"You can reset or delete your Android Advertising ID or opt out of personalized ads on Android via ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("em", { children: "Settings → Google → Ads" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 588,
											columnNumber: 117
										}, void 0),
										", or on the web at",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "https://www.google.com/settings/ads",
											target: "_blank",
											rel: "noopener noreferrer",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "Google Ads Settings"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 589,
											columnNumber: 19
										}, void 0),
										" ",
										"or",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "https://www.aboutads.info/choices/",
											target: "_blank",
											rel: "noopener noreferrer",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "aboutads.info"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 598,
											columnNumber: 19
										}, void 0),
										", and review",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: "https://policies.google.com/technologies/partner-sites",
											target: "_blank",
											rel: "noopener noreferrer",
											className: "text-[#2563EB] underline underline-offset-2",
											children: "Google’s Partner Sites & Apps Privacy Policy"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 607,
											columnNumber: 19
										}, void 0),
										"."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 587,
										columnNumber: 17
									}, void 0)
								]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 557,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "10. Your Privacy Rights, Children’s Privacy & Contact Us"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 620,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
									"Depending on your jurisdiction (GDPR, CCPA/CPRA, India DPDP Act 2023), you have rights to access, export, correct, delete your data, and withdraw consent for Google Drive integration or personalized ads at any time. Neither 123PDFWORLD nor JiggyBoard is directed to children under 13 and we do not knowingly collect their personal data. For any privacy inquiry, contact ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123pdfworld.com" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 622,
										columnNumber: 389
									}, void 0),
									" at",
									" ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "mailto:ceo@123pdfworld.com",
										className: "text-[#2563EB] underline underline-offset-2",
										children: "ceo@123pdfworld.com"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 623,
										columnNumber: 19
									}, void 0),
									" ",
									"or HIG 11 & 12, Tanesha Nagar, Manikonda, Hyderabad - 500089, Telangana, India."
								] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 621,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 619,
								columnNumber: 15
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 416,
						columnNumber: 13
					}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "space-y-5 text-sm text-slate-700 leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "1. User Accounts & Access"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 633,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "123PDFWORLD’s local PDF tools and standalone offline reader can be used without signing in. If you voluntarily sign in with your Google account to sync files with your Google Drive, you are responsible for safeguarding your account credentials, connected devices, and activity performed during your session." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 634,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 632,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "2. Acceptable Use"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 640,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "You agree to use 123PDFWORLD only for lawful personal, educational, or business purposes and to ensure you have full legal authorization to upload, import, edit, convert, or distribute any document processed through the application." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 641,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 639,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "3. Document Ownership"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 647,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "You retain complete ownership and intellectual property rights over all PDFs, scanned images, annotations, signatures, and converted files. 123PDFWORLD claims no ownership over your documents." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 648,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 646,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "4. File Processing & Google Drive Sync"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 654,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "Document viewing, editing, camera scanning, compression, OCR, voice reading, and Office conversions run locally on your device. Automated OCR and format conversions may contain recognition or layout inaccuracies, so you should verify output files before relying on them. Optional Google Drive sync stores files in your personal Google Drive folder subject to Google’s terms, and you remain responsible for maintaining backups of important documents." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 655,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 653,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "5. Electronic & Digital Signatures"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 661,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "123PDFWORLD provides visual signature placement tools and local X.509 / USB DSC token signing utilities for PDF documents and does not act as a certificate authority, identity verifier, or legal advisor. You are responsible for confirming whether a signed PDF satisfies legal or contractual requirements for your jurisdiction and use case." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 662,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 660,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "6. Prohibited Activities"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 668,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
									className: "list-disc pl-5 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: "Uploading or distributing unlawful, infringing, fraudulent, or malicious content." }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 670,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: "Abusing the URL import proxy to probe private networks or retrieve unauthorized resources." }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 671,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: "Attempting to disrupt, overload, scrape, or bypass security controls of the service." }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 672,
											columnNumber: 19
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: "Using the tool to forge signatures or falsify documents." }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 673,
											columnNumber: 19
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 669,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 667,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								id: "astachamma-subscriptions",
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
										className: "font-display text-lg font-bold text-slate-900",
										children: "7. Subscriptions, 7-Day Free Trial, Auto-Renewal & Cancellation"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 678,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123PDFWORLD PDF Suite:" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 680,
										columnNumber: 19
									}, void 0), " All core 123PDFWORLD web PDF tools and standalone offline PDF readers are available free of charge without paid subscriptions or recurring billing."] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 679,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Asta Chamma / JiggyBoard Premium (Google Play Billing):" }, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 683,
											columnNumber: 19
										}, void 0),
										" Our Android game (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "com.aistudio.jiggyboard.svsiwn"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 683,
											columnNumber: 110
										}, void 0),
										") offers optional auto-renewing Monthly (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "asta_chamma_premium_monthly"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 683,
											columnNumber: 250
										}, void 0),
										") and Yearly (",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("code", {
											className: "font-mono text-xs bg-slate-100 rounded px-1",
											children: "asta_chamma_premium_yearly"
										}, void 0, false, {
											fileName: _jsxFileName,
											lineNumber: 683,
											columnNumber: 360
										}, void 0),
										") subscriptions via Google Play Billing. Active subscriptions unlock ad-free play, Trident Bull Rider, interactive 3D coin packs (Shiva Linga Warrior, Super Guardians Pack, Turbo Mecha Cars), matching 3D themed boards (Mahishmati Temple 3D, Command Deck 3D, Cyber Speedway 3D), and early access to upcoming Premium modes such as Hard Level (Pedda Asta Chamma)."
									] }, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 682,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
										className: "list-disc pl-5 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "7-Day Free Trial & Auto-Renewal:" }, void 0, false, {
												fileName: _jsxFileName,
												lineNumber: 686,
												columnNumber: 23
											}, void 0), " Eligible new subscribers receive a 7-day free trial. Unless cancelled at least 24 hours before the trial or current billing period ends, the subscription automatically converts/renews and Google Play charges your selected payment method at the price shown at checkout."] }, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 686,
												columnNumber: 19
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Cancel Anytime in Google Play:" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 687,
													columnNumber: 23
												}, void 0),
												" Manage or cancel anytime via ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("em", { children: "Google Play Store → Profile → Payments & subscriptions → Subscriptions → Asta Chamma" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 687,
													columnNumber: 100
												}, void 0),
												" (or ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
													href: "https://play.google.com/store/account/subscriptions?package=com.aistudio.jiggyboard.svsiwn",
													target: "_blank",
													rel: "noopener noreferrer",
													className: "text-[#2563EB] underline underline-offset-2",
													children: "Google Play Subscriptions"
												}, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 687,
													columnNumber: 222
												}, void 0),
												"). Uninstalling the app does not cancel a subscription."
											] }, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 687,
												columnNumber: 19
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "Access, Restore Purchases, Fair Play & Refunds:" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 688,
													columnNumber: 23
												}, void 0),
												" Access continues until the end of the paid period, after which the app reverts to the ad-supported free tier. Use ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("em", { children: "Restore Purchases" }, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 688,
													columnNumber: 206
												}, void 0),
												" inside the app on reinstall or a new device signed into the same Google Account. Refunds are handled exclusively under Google Play’s refund policy. Asta Chamma is strictly for entertainment and offers no real-money gambling or cash prizes. Full terms: ",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
													href: "/astachamma/privacy-policy#subscription-terms",
													className: "text-[#2563EB] underline underline-offset-2",
													children: "123pdfworld.com/astachamma/privacy-policy"
												}, void 0, false, {
													fileName: _jsxFileName,
													lineNumber: 688,
													columnNumber: 491
												}, void 0),
												"."
											] }, void 0, true, {
												fileName: _jsxFileName,
												lineNumber: 688,
												columnNumber: 19
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName,
										lineNumber: 685,
										columnNumber: 17
									}, void 0)
								]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 677,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "8. Disclaimers & Limitation of Liability"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 693,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
									"123PDFWORLD is provided “as is” and “as available” without express or implied warranties. To the maximum extent permitted by law, ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123pdfworld.com" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 695,
										columnNumber: 173
									}, void 0),
									" is not liable for indirect, incidental, consequential, or punitive damages or loss of data or documents arising from use of the service."
								] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 694,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 692,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "9. Termination"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 700,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: "You may stop using 123PDFWORLD, clear local browser storage, and revoke Google Drive access at any time. We may restrict or terminate access to the hosted service for violations of these Terms or service abuse, or update/discontinue features where needed." }, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 701,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 699,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: "10. Governing Law & Contact"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 707,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", { children: [
									"These Terms are governed by the laws of India, and disputes shall be resolved in the competent courts of Hyderabad, Telangana, India. Contact ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123pdfworld.com" }, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 709,
										columnNumber: 161
									}, void 0),
									" at",
									" ",
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "mailto:ceo@123pdfworld.com",
										className: "text-[#2563EB] underline underline-offset-2",
										children: "ceo@123pdfworld.com"
									}, void 0, false, {
										fileName: _jsxFileName,
										lineNumber: 710,
										columnNumber: 19
									}, void 0),
									" ",
									"or HIG 11 & 12, Tanesha Nagar, Manikonda, Hyderabad - 500089."
								] }, void 0, true, {
									fileName: _jsxFileName,
									lineNumber: 708,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName,
								lineNumber: 706,
								columnNumber: 15
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 631,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("footer", {
						className: "pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "123PDFWORLD · VIKSHIT BHARAT TECHNOLOGIES" }, void 0, false, {
							fileName: _jsxFileName,
							lineNumber: 720,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex flex-wrap items-center gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/",
									onClick: (e) => {
										e.preventDefault();
										onNavigate(null);
									},
									className: "text-slate-700 hover:text-blue-600 font-medium",
									children: "Home"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 722,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/about",
									onClick: (e) => {
										e.preventDefault();
										onNavigate("about");
									},
									className: "text-slate-700 hover:text-blue-600 font-medium",
									children: "About Us"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 732,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/support",
									onClick: (e) => {
										e.preventDefault();
										onNavigate("support");
									},
									className: "text-slate-700 hover:text-blue-600 font-medium",
									children: "Support"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 742,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/privacy",
									onClick: (e) => {
										e.preventDefault();
										onNavigate("privacy-policy");
									},
									className: "text-slate-700 hover:text-blue-600 font-medium",
									children: "Privacy Policy"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 752,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/terms",
									onClick: (e) => {
										e.preventDefault();
										onNavigate("terms-and-conditions");
									},
									className: "text-slate-700 hover:text-blue-600 font-medium",
									children: "Terms & Conditions"
								}, void 0, false, {
									fileName: _jsxFileName,
									lineNumber: 762,
									columnNumber: 15
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName,
							lineNumber: 721,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName,
						lineNumber: 719,
						columnNumber: 11
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName,
				lineNumber: 114,
				columnNumber: 9
			}, void 0)
		}, void 0, false, {
			fileName: _jsxFileName,
			lineNumber: 113,
			columnNumber: 7
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName,
		lineNumber: 21,
		columnNumber: 5
	}, void 0);
};
export { LegalPage };
