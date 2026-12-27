const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./PdfViewerEditor-3NiLscPe.js","./rolldown-runtime-BOZwL7Z0.js","./vendor-react-peF8Izb3.js","./logo-123pdfworld-Bzg75FeV.js","./pdfEngine-Bx7t_u3s.js","./es-aCXhuy4m.js","./LegalPages-F9lzEr6g.js"])))=>i.map(i=>d[i]);
import { o as __toESM, r as __exportAll } from "./rolldown-runtime-BOZwL7Z0.js";
import { i as require_react, n as require_client, r as require_react_dom, t as require_jsx_dev_runtime } from "./vendor-react-peF8Izb3.js";
import { i as createLucideIcon, n as LoaderCircle, r as Check, t as logo_123pdfworld_default } from "./logo-123pdfworld-Bzg75FeV.js";
import { S as PDFNumber, _ as PDFStream, b as PDFBool, g as PDFRawStream, h as PDFRef, m as PDFHexString, n as PDFDocument, p as PDFString, v as PDFDict, x as PDFArray, y as PDFName } from "./es-aCXhuy4m.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// \0stub:virtual:pwa-register
var import_client = require_client();
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowUpRight = createLucideIcon("arrow-up-right", [["path", {
	d: "M7 7h10v10",
	key: "1tivn9"
}], ["path", {
	d: "M7 17 17 7",
	key: "1vkiza"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Award = createLucideIcon("award", [["path", {
	d: "m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526",
	key: "1yiouv"
}], ["circle", {
	cx: "12",
	cy: "8",
	r: "6",
	key: "1vp47v"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Bluetooth = createLucideIcon("bluetooth", [["path", {
	d: "m7 7 10 10-5 5V2l5 5L7 17",
	key: "1q5490"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BookOpen = createLucideIcon("book-open", [["path", {
	d: "M12 7v14",
	key: "1akyts"
}], ["path", {
	d: "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
	key: "ruj8y"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Camera = createLucideIcon("camera", [["path", {
	d: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z",
	key: "18u6gg"
}], ["circle", {
	cx: "12",
	cy: "13",
	r: "3",
	key: "1vg3eu"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronDown = createLucideIcon("chevron-down", [["path", {
	d: "m6 9 6 6 6-6",
	key: "qrunsl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleAlert = createLucideIcon("circle-alert", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["line", {
		x1: "12",
		x2: "12",
		y1: "8",
		y2: "12",
		key: "1pkeuh"
	}],
	["line", {
		x1: "12",
		x2: "12.01",
		y1: "16",
		y2: "16",
		key: "4dfq90"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleCheck = createLucideIcon("circle-check", [["circle", {
	cx: "12",
	cy: "12",
	r: "10",
	key: "1mglay"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleQuestionMark = createLucideIcon("circle-question-mark", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3",
		key: "1u773s"
	}],
	["path", {
		d: "M12 17h.01",
		key: "p32p05"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CloudOff = createLucideIcon("cloud-off", [
	["path", {
		d: "m2 2 20 20",
		key: "1ooewy"
	}],
	["path", {
		d: "M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193",
		key: "yfwify"
	}],
	["path", {
		d: "M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07",
		key: "jlfiyv"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CloudUpload = createLucideIcon("cloud-upload", [
	["path", {
		d: "M12 13v8",
		key: "1l5pq0"
	}],
	["path", {
		d: "M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242",
		key: "1pljnt"
	}],
	["path", {
		d: "m8 17 4-4 4 4",
		key: "1quai1"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Cloud = createLucideIcon("cloud", [["path", {
	d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z",
	key: "p7xjir"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Download = createLucideIcon("download", [
	["path", {
		d: "M12 15V3",
		key: "m9g1x1"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}],
	["path", {
		d: "m7 10 5 5 5-5",
		key: "brsn70"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var EllipsisVertical = createLucideIcon("ellipsis-vertical", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "1",
		key: "41hilf"
	}],
	["circle", {
		cx: "12",
		cy: "5",
		r: "1",
		key: "gxeob9"
	}],
	["circle", {
		cx: "12",
		cy: "19",
		r: "1",
		key: "lyex9k"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ExternalLink = createLucideIcon("external-link", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "M10 14 21 3",
		key: "gplh6r"
	}],
	["path", {
		d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
		key: "a6xqqp"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileCheck2 = createLucideIcon("file-check-2", [
	["path", {
		d: "M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",
		key: "1pf5j1"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "m3 15 2 2 4-4",
		key: "1lhrkk"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileText = createLucideIcon("file-text", [
	["path", {
		d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
		key: "1rqfz7"
	}],
	["path", {
		d: "M14 2v4a2 2 0 0 0 2 2h4",
		key: "tnqrlb"
	}],
	["path", {
		d: "M10 9H8",
		key: "b1mrlr"
	}],
	["path", {
		d: "M16 13H8",
		key: "t4e002"
	}],
	["path", {
		d: "M16 17H8",
		key: "z1uh3a"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderInput = createLucideIcon("folder-input", [
	["path", {
		d: "M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1",
		key: "fm4g5t"
	}],
	["path", {
		d: "M2 13h10",
		key: "pgb2dq"
	}],
	["path", {
		d: "m9 16 3-3-3-3",
		key: "6m91ic"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderOpen = createLucideIcon("folder-open", [["path", {
	d: "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
	key: "usdka0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FolderPlus = createLucideIcon("folder-plus", [
	["path", {
		d: "M12 10v6",
		key: "1bos4e"
	}],
	["path", {
		d: "M9 13h6",
		key: "1uhe8q"
	}],
	["path", {
		d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
		key: "1kt360"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Folder = createLucideIcon("folder", [["path", {
	d: "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
	key: "1kt360"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var HardDrive = createLucideIcon("hard-drive", [
	["line", {
		x1: "22",
		x2: "2",
		y1: "12",
		y2: "12",
		key: "1y58io"
	}],
	["path", {
		d: "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
		key: "oot6mr"
	}],
	["line", {
		x1: "6",
		x2: "6.01",
		y1: "16",
		y2: "16",
		key: "sgf278"
	}],
	["line", {
		x1: "10",
		x2: "10.01",
		y1: "16",
		y2: "16",
		key: "1l4acy"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Heart = createLucideIcon("heart", [["path", {
	d: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
	key: "mvr1a0"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Highlighter = createLucideIcon("highlighter", [["path", {
	d: "m9 11-6 6v3h9l3-3",
	key: "1a3l36"
}], ["path", {
	d: "m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4",
	key: "14a9rk"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Info = createLucideIcon("info", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M12 16v-4",
		key: "1dtifu"
	}],
	["path", {
		d: "M12 8h.01",
		key: "e9boi3"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Laptop = createLucideIcon("laptop", [["path", {
	d: "M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z",
	key: "1pdavp"
}], ["path", {
	d: "M20.054 15.987H3.946",
	key: "14rxg9"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Layers = createLucideIcon("layers", [
	["path", {
		d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
		key: "zw3jo"
	}],
	["path", {
		d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
		key: "1wduqc"
	}],
	["path", {
		d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
		key: "kqbvx6"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var LayoutGrid = createLucideIcon("layout-grid", [
	["rect", {
		width: "7",
		height: "7",
		x: "3",
		y: "3",
		rx: "1",
		key: "1g98yp"
	}],
	["rect", {
		width: "7",
		height: "7",
		x: "14",
		y: "3",
		rx: "1",
		key: "6d4xhi"
	}],
	["rect", {
		width: "7",
		height: "7",
		x: "14",
		y: "14",
		rx: "1",
		key: "nxv5o0"
	}],
	["rect", {
		width: "7",
		height: "7",
		x: "3",
		y: "14",
		rx: "1",
		key: "1bb6yr"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var List = createLucideIcon("list", [
	["path", {
		d: "M3 5h.01",
		key: "18ugdj"
	}],
	["path", {
		d: "M3 12h.01",
		key: "nlz23k"
	}],
	["path", {
		d: "M3 19h.01",
		key: "noohij"
	}],
	["path", {
		d: "M8 5h13",
		key: "1pao27"
	}],
	["path", {
		d: "M8 12h13",
		key: "1za7za"
	}],
	["path", {
		d: "M8 19h13",
		key: "m83p4d"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Lock = createLucideIcon("lock", [["rect", {
	width: "18",
	height: "11",
	x: "3",
	y: "11",
	rx: "2",
	ry: "2",
	key: "1w4ew1"
}], ["path", {
	d: "M7 11V7a5 5 0 0 1 10 0v4",
	key: "fwvmzm"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var LogOut = createLucideIcon("log-out", [
	["path", {
		d: "m16 17 5-5-5-5",
		key: "1bji2h"
	}],
	["path", {
		d: "M21 12H9",
		key: "dn1m92"
	}],
	["path", {
		d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",
		key: "1uf3rs"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Mail = createLucideIcon("mail", [["path", {
	d: "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",
	key: "132q7q"
}], ["rect", {
	x: "2",
	y: "4",
	width: "20",
	height: "16",
	rx: "2",
	key: "izxlao"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MessageCircle = createLucideIcon("message-circle", [["path", {
	d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719",
	key: "1sd12s"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var PenTool = createLucideIcon("pen-tool", [
	["path", {
		d: "M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z",
		key: "nt11vn"
	}],
	["path", {
		d: "m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18",
		key: "15qc1e"
	}],
	["path", {
		d: "m2.3 2.3 7.286 7.286",
		key: "1wuzzi"
	}],
	["circle", {
		cx: "11",
		cy: "11",
		r: "2",
		key: "xmgehs"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pencil = createLucideIcon("pencil", [["path", {
	d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
	key: "1a8usu"
}], ["path", {
	d: "m15 5 4 4",
	key: "1mk7zo"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RefreshCw = createLucideIcon("refresh-cw", [
	["path", {
		d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",
		key: "v9h5vc"
	}],
	["path", {
		d: "M21 3v5h-5",
		key: "1q7to0"
	}],
	["path", {
		d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",
		key: "3uifl3"
	}],
	["path", {
		d: "M8 16H3v5",
		key: "1cv678"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var RotateCcw = createLucideIcon("rotate-ccw", [["path", {
	d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
	key: "1357e3"
}], ["path", {
	d: "M3 3v5h5",
	key: "1xhq8a"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Search = createLucideIcon("search", [["path", {
	d: "m21 21-4.34-4.34",
	key: "14j7rj"
}], ["circle", {
	cx: "11",
	cy: "11",
	r: "8",
	key: "4ej97u"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Share2 = createLucideIcon("share-2", [
	["circle", {
		cx: "18",
		cy: "5",
		r: "3",
		key: "gq8acd"
	}],
	["circle", {
		cx: "6",
		cy: "12",
		r: "3",
		key: "w7nqdw"
	}],
	["circle", {
		cx: "18",
		cy: "19",
		r: "3",
		key: "1xt0gg"
	}],
	["line", {
		x1: "8.59",
		x2: "15.42",
		y1: "13.51",
		y2: "17.49",
		key: "47mynk"
	}],
	["line", {
		x1: "15.41",
		x2: "8.59",
		y1: "6.51",
		y2: "10.49",
		key: "1n3mei"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ShieldCheck = createLucideIcon("shield-check", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}], ["path", {
	d: "m9 12 2 2 4-4",
	key: "dzmm74"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Smartphone = createLucideIcon("smartphone", [["rect", {
	width: "14",
	height: "20",
	x: "5",
	y: "2",
	rx: "2",
	ry: "2",
	key: "1yt0o3"
}], ["path", {
	d: "M12 18h.01",
	key: "mhygvu"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Sparkles = createLucideIcon("sparkles", [
	["path", {
		d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
		key: "1s2grr"
	}],
	["path", {
		d: "M20 2v4",
		key: "1rf3ol"
	}],
	["path", {
		d: "M22 4h-4",
		key: "gwowj6"
	}],
	["circle", {
		cx: "4",
		cy: "20",
		r: "2",
		key: "6kqj1y"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Star = createLucideIcon("star", [["path", {
	d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
	key: "r04s7s"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Terminal = createLucideIcon("terminal", [["path", {
	d: "M12 19h8",
	key: "baeox8"
}], ["path", {
	d: "m4 17 6-6-6-6",
	key: "1yngyt"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Trash2 = createLucideIcon("trash-2", [
	["path", {
		d: "M10 11v6",
		key: "nco0om"
	}],
	["path", {
		d: "M14 11v6",
		key: "outv1u"
	}],
	["path", {
		d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
		key: "miytrc"
	}],
	["path", {
		d: "M3 6h18",
		key: "d0wm0j"
	}],
	["path", {
		d: "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
		key: "e791ji"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var TriangleAlert = createLucideIcon("triangle-alert", [
	["path", {
		d: "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",
		key: "wmoenq"
	}],
	["path", {
		d: "M12 9v4",
		key: "juzpu7"
	}],
	["path", {
		d: "M12 17h.01",
		key: "p32p05"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Upload = createLucideIcon("upload", [
	["path", {
		d: "M12 3v12",
		key: "1x0j5s"
	}],
	["path", {
		d: "m17 8-5-5-5 5",
		key: "7q97r8"
	}],
	["path", {
		d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",
		key: "ih7n3h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Usb = createLucideIcon("usb", [
	["circle", {
		cx: "10",
		cy: "7",
		r: "1",
		key: "dypaad"
	}],
	["circle", {
		cx: "4",
		cy: "20",
		r: "1",
		key: "22iqad"
	}],
	["path", {
		d: "M4.7 19.3 19 5",
		key: "1enqfc"
	}],
	["path", {
		d: "m21 3-3 1 2 2Z",
		key: "d3ov82"
	}],
	["path", {
		d: "M9.26 7.68 5 12l2 5",
		key: "1esawj"
	}],
	["path", {
		d: "m10 14 5 2 3.5-3.5",
		key: "v8oal5"
	}],
	["path", {
		d: "m18 12 1-1 1 1-1 1Z",
		key: "1bh22v"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Volume2 = createLucideIcon("volume-2", [
	["path", {
		d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
		key: "uqj9uw"
	}],
	["path", {
		d: "M16 9a5 5 0 0 1 0 6",
		key: "1q6k2b"
	}],
	["path", {
		d: "M19.364 18.364a9 9 0 0 0 0-12.728",
		key: "ijwkga"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var VolumeX = createLucideIcon("volume-x", [
	["path", {
		d: "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",
		key: "uqj9uw"
	}],
	["line", {
		x1: "22",
		x2: "16",
		y1: "9",
		y2: "15",
		key: "1ewh16"
	}],
	["line", {
		x1: "16",
		x2: "22",
		y1: "9",
		y2: "15",
		key: "5ykzw1"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var WifiOff = createLucideIcon("wifi-off", [
	["path", {
		d: "M12 20h.01",
		key: "zekei9"
	}],
	["path", {
		d: "M8.5 16.429a5 5 0 0 1 7 0",
		key: "1bycff"
	}],
	["path", {
		d: "M5 12.859a10 10 0 0 1 5.17-2.69",
		key: "1dl1wf"
	}],
	["path", {
		d: "M19 12.859a10 10 0 0 0-2.007-1.523",
		key: "4k23kn"
	}],
	["path", {
		d: "M2 8.82a15 15 0 0 1 4.177-2.643",
		key: "1grhjp"
	}],
	["path", {
		d: "M22 8.82a15 15 0 0 0-11.288-3.764",
		key: "z3jwby"
	}],
	["path", {
		d: "m2 2 20 20",
		key: "1ooewy"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Wrench = createLucideIcon("wrench", [["path", {
	d: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z",
	key: "1ngwbx"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var X = createLucideIcon("x", [["path", {
	d: "M18 6 6 18",
	key: "1bl5f8"
}], ["path", {
	d: "m6 6 12 12",
	key: "d8bk6v"
}]]);
// \0stub:src/lib/firebase.ts
var import_react = /* @__PURE__ */ __toESM(require_react());
function getKeepLoggedInPreference() {
	return false;
}
var UnauthorizedDomainError = class extends Error {
	constructor(hostname = "") {
		super("Offline Chrome Extension Reader");
		this.name = "UnauthorizedDomainError";
		this.hostname = hostname;
	}
};
async function ensureFreshDriveTokenIfKeptLoggedIn() {
	return {
		user: null,
		token: null
	};
}
function initAuth(listeners) {
	if (listeners && typeof listeners.onSignedOut === "function") Promise.resolve().then(() => listeners.onSignedOut());
	return () => {};
}
async function signInWithGoogleDrive() {
	throw new Error("Google Drive sync is disabled in the standalone offline Chrome Reader.");
}
function getDriveAccessToken() {
	return null;
}
async function signOutGoogle() {}
// \0stub:src/lib/googleDrive.ts
var DriveAuthError = class extends Error {
	constructor(message = "Offline mode") {
		super(message);
		this.name = "DriveAuthError";
	}
};
function getCachedDocFlowFolderId() {
	return null;
}
function getDriveFolderUrl() {
	return null;
}
async function ensureDocFlowFolder() {
	throw new DriveAuthError("OFFLINE");
}
async function uploadNewPdfToGoogleDrive() {
	throw new DriveAuthError("OFFLINE");
}
async function downloadPdfFromGoogleDrive() {
	throw new DriveAuthError("OFFLINE");
}
async function getDriveFileMeta() {
	throw new DriveAuthError("OFFLINE");
}
function useAiScannerEngine() {
	const [engine] = (0, import_react.useState)("offline");
	return [engine, () => {}];
}
async function runGoogleAccountImageOcr() {
	throw new Error("Offline mode");
}
async function detectEditableRegionsWithGoogleAccount() {
	return [];
}
// src/lib/pdfSecurity.ts
/**
* Checks whether raw bytes contain a `%PDF-` header within the first 1024 bytes
* (per ISO 32000-1 Implementation Note 13).
*/
function findPdfHeaderOffset(bytes) {
	if (!bytes || bytes.length < 8) return -1;
	const limit = Math.min(bytes.length - 5, 1024);
	for (let i = 0; i <= limit; i++) if (bytes[i] === 37 && bytes[i + 1] === 80 && bytes[i + 2] === 68 && bytes[i + 3] === 70 && bytes[i + 4] === 45) return i;
	return -1;
}
function hasValidPdfHeader(bytes) {
	return findPdfHeaderOffset(bytes) >= 0;
}
/**
* Strips any leading garbage / BOM bytes before `%PDF-` so strict parsers like pdf-lib can load the file.
*/
function stripLeadingPdfJunk(bytes) {
	const offset = findPdfHeaderOffset(bytes);
	if (offset > 0) return bytes.subarray(offset);
	return bytes;
}
var PDF_PADDING = new Uint8Array([
	40,
	191,
	78,
	94,
	78,
	117,
	138,
	65,
	100,
	0,
	78,
	86,
	255,
	250,
	1,
	8,
	46,
	46,
	0,
	182,
	208,
	104,
	62,
	128,
	47,
	12,
	169,
	254,
	100,
	83,
	105,
	122
]);
function md5(input) {
	const s = [
		7,
		12,
		17,
		22,
		7,
		12,
		17,
		22,
		7,
		12,
		17,
		22,
		7,
		12,
		17,
		22,
		5,
		9,
		14,
		20,
		5,
		9,
		14,
		20,
		5,
		9,
		14,
		20,
		5,
		9,
		14,
		20,
		4,
		11,
		16,
		23,
		4,
		11,
		16,
		23,
		4,
		11,
		16,
		23,
		4,
		11,
		16,
		23,
		6,
		10,
		15,
		21,
		6,
		10,
		15,
		21,
		6,
		10,
		15,
		21,
		6,
		10,
		15,
		21
	];
	const K = new Uint32Array([
		0xd76aa478,
		0xe8c7b756,
		606105819,
		0xc1bdceee,
		0xf57c0faf,
		0x4787c62a,
		0xa8304613,
		0xfd469501,
		0x698098d8,
		0x8b44f7af,
		0xffff5bb1,
		0x895cd7be,
		0x6b901122,
		0xfd987193,
		0xa679438e,
		0x49b40821,
		0xf61e2562,
		0xc040b340,
		643717713,
		0xe9b6c7aa,
		0xd62f105d,
		38016083,
		0xd8a1e681,
		0xe7d3fbc8,
		568446438,
		0xc33707d6,
		0xf4d50d87,
		0x455a14ed,
		0xa9e3e905,
		0xfcefa3f8,
		0x676f02d9,
		0x8d2a4c8a,
		0xfffa3942,
		0x8771f681,
		0x6d9d6122,
		0xfde5380c,
		0xa4beea44,
		0x4bdecfa9,
		0xf6bb4b60,
		0xbebfbc70,
		681279174,
		0xeaa127fa,
		0xd4ef3085,
		76029189,
		0xd9d4d039,
		0xe6db99e5,
		530742520,
		0xc4ac5665,
		0xf4292244,
		0x432aff97,
		0xab9423a7,
		0xfc93a039,
		0x655b59c3,
		0x8f0ccc92,
		0xffeff47d,
		0x85845dd1,
		0x6fa87e4f,
		0xfe2ce6e0,
		0xa3014314,
		0x4e0811a1,
		0xf7537e82,
		0xbd3af235,
		718787259,
		0xeb86d391
	]);
	const origLen = input.length;
	const bitLen = origLen * 8;
	const padLen = (56 - (origLen + 1) % 64 + 64) % 64;
	const totalLen = origLen + 1 + padLen + 8;
	const msg = new Uint8Array(totalLen);
	msg.set(input);
	msg[origLen] = 128;
	const view = new DataView(msg.buffer);
	view.setUint32(totalLen - 8, bitLen >>> 0, true);
	view.setUint32(totalLen - 4, Math.floor(bitLen / 4294967296) >>> 0, true);
	let a0 = 0x67452301;
	let b0 = 0xefcdab89;
	let c0 = 0x98badcfe;
	let d0 = 271733878;
	const M = /* @__PURE__ */ new Uint32Array(16);
	for (let offset = 0; offset < totalLen; offset += 64) {
		for (let j = 0; j < 16; j++) M[j] = view.getUint32(offset + j * 4, true);
		let A = a0;
		let B = b0;
		let C = c0;
		let D = d0;
		for (let i = 0; i < 64; i++) {
			let F = 0;
			let g = 0;
			if (i < 16) {
				F = B & C | ~B & D;
				g = i;
			} else if (i < 32) {
				F = D & B | ~D & C;
				g = (5 * i + 1) % 16;
			} else if (i < 48) {
				F = B ^ C ^ D;
				g = (3 * i + 5) % 16;
			} else {
				F = C ^ (B | ~D);
				g = 7 * i % 16;
			}
			const sum = A + F + K[i] + M[g] >>> 0;
			const rot = (sum << s[i] | sum >>> 32 - s[i]) >>> 0;
			A = D;
			D = C;
			C = B;
			B = B + rot >>> 0;
		}
		a0 = a0 + A >>> 0;
		b0 = b0 + B >>> 0;
		c0 = c0 + C >>> 0;
		d0 = d0 + D >>> 0;
	}
	const out = /* @__PURE__ */ new Uint8Array(16);
	const outView = new DataView(out.buffer);
	outView.setUint32(0, a0, true);
	outView.setUint32(4, b0, true);
	outView.setUint32(8, c0, true);
	outView.setUint32(12, d0, true);
	return out;
}
function rc4(key, data) {
	const S = /* @__PURE__ */ new Uint8Array(256);
	for (let i = 0; i < 256; i++) S[i] = i;
	let j = 0;
	for (let i = 0; i < 256; i++) {
		j = j + S[i] + key[i % key.length] & 255;
		const tmp = S[i];
		S[i] = S[j];
		S[j] = tmp;
	}
	const out = new Uint8Array(data.length);
	let i = 0;
	j = 0;
	for (let k = 0; k < data.length; k++) {
		i = i + 1 & 255;
		j = j + S[i] & 255;
		const tmp = S[i];
		S[i] = S[j];
		S[j] = tmp;
		const rnd = S[S[i] + S[j] & 255];
		out[k] = data[k] ^ rnd;
	}
	return out;
}
function concatBytes(...chunks) {
	const total = chunks.reduce((acc, c) => acc + c.length, 0);
	const out = new Uint8Array(total);
	let offset = 0;
	for (const c of chunks) {
		out.set(c, offset);
		offset += c.length;
	}
	return out;
}
function bytesToHex(bytes) {
	let hex = "";
	for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
	return hex.toUpperCase();
}
function padPassword(password) {
	const raw = new Uint8Array(password.length);
	for (let i = 0; i < password.length; i++) raw[i] = password.charCodeAt(i) & 255;
	const out = /* @__PURE__ */ new Uint8Array(32);
	const take = Math.min(32, raw.length);
	out.set(raw.subarray(0, take), 0);
	if (take < 32) out.set(PDF_PADDING.subarray(0, 32 - take), take);
	return out;
}
function buildPermissionsFlag(perms) {
	let p = 0xfffff0c0;
	if (perms?.allowPrint ?? true) {
		p |= 4;
		p |= 2048;
	}
	if (perms?.allowModify ?? false) {
		p |= 8;
		p |= 1024;
	}
	if (perms?.allowCopy ?? false) {
		p |= 16;
		p |= 512;
	}
	if (perms?.allowAnnotate ?? false) {
		p |= 32;
		p |= 256;
	}
	return p | 0;
}
function computeOwnerValue(userPwd, ownerPwd) {
	let hash = md5(padPassword(ownerPwd || userPwd));
	for (let i = 0; i < 50; i++) hash = md5(hash);
	const rc4Key = hash.subarray(0, 16);
	let encrypted = rc4(rc4Key, padPassword(userPwd));
	for (let i = 1; i <= 19; i++) {
		const iterKey = /* @__PURE__ */ new Uint8Array(16);
		for (let j = 0; j < 16; j++) iterKey[j] = rc4Key[j] ^ i;
		encrypted = rc4(iterKey, encrypted);
	}
	return encrypted;
}
function computeEncryptionKey(userPwd, ownerValue, permissions, fileId) {
	const pBytes = /* @__PURE__ */ new Uint8Array(4);
	new DataView(pBytes.buffer).setInt32(0, permissions, true);
	let hash = md5(concatBytes(padPassword(userPwd), ownerValue, pBytes, fileId));
	for (let i = 0; i < 50; i++) hash = md5(hash.subarray(0, 16));
	return hash.subarray(0, 16);
}
function computeUserValue(encKey, fileId) {
	let encrypted = rc4(encKey, md5(concatBytes(PDF_PADDING, fileId)));
	for (let i = 1; i <= 19; i++) {
		const iterKey = new Uint8Array(encKey.length);
		for (let j = 0; j < encKey.length; j++) iterKey[j] = encKey[j] ^ i;
		encrypted = rc4(iterKey, encrypted);
	}
	const out = /* @__PURE__ */ new Uint8Array(32);
	out.set(encrypted, 0);
	out.set(PDF_PADDING.subarray(0, 16), 16);
	return out;
}
function computeObjectKey(encKey, objNum, genNum, isAes = false) {
	return md5(concatBytes(encKey, isAes ? new Uint8Array([
		objNum & 255,
		objNum >>> 8 & 255,
		objNum >>> 16 & 255,
		genNum & 255,
		genNum >>> 8 & 255,
		115,
		65,
		108,
		84
	]) : new Uint8Array([
		objNum & 255,
		objNum >>> 8 & 255,
		objNum >>> 16 & 255,
		genNum & 255,
		genNum >>> 8 & 255
	]))).subarray(0, Math.min(encKey.length + 5, 16));
}
function encryptPdfObjectInPlace(obj, objKey, skipDict) {
	if (obj === skipDict) return obj;
	if (obj instanceof PDFString) {
		const cipher = rc4(objKey, obj.asBytes());
		return PDFHexString.of(bytesToHex(cipher));
	}
	if (obj instanceof PDFHexString) {
		const cipher = rc4(objKey, obj.asBytes());
		return PDFHexString.of(bytesToHex(cipher));
	}
	if (obj instanceof PDFStream) {
		obj.updateDict();
		const encryptedContents = rc4(objKey, obj.getContents());
		obj.dict.set(PDFName.of("Length"), PDFNumber.of(encryptedContents.length));
		for (const [k, v] of obj.dict.entries()) {
			const replaced = encryptPdfObjectInPlace(v, objKey, skipDict);
			if (replaced !== v) obj.dict.set(k, replaced);
		}
		return PDFRawStream.of(obj.dict, encryptedContents);
	}
	if (obj instanceof PDFArray) {
		for (let i = 0; i < obj.size(); i++) {
			const item = obj.get(i);
			const replaced = encryptPdfObjectInPlace(item, objKey, skipDict);
			if (replaced !== item) obj.set(i, replaced);
		}
		return obj;
	}
	if (obj instanceof PDFDict) {
		for (const [k, v] of obj.entries()) {
			const replaced = encryptPdfObjectInPlace(v, objKey, skipDict);
			if (replaced !== v) obj.set(k, replaced);
		}
		return obj;
	}
	return obj;
}
/**
* Encrypts a PDF 100% offline using ISO 32000-1 Standard Security Handler (V=2, R=3, 128-bit RC4).
* Compatible with Adobe Acrobat Reader, Chrome, Edge, Firefox, Preview, and PDF.js.
*/
async function encryptPdfOffline(pdfBytes, options) {
	const userPassword = options.userPassword ?? "";
	const ownerPassword = options.ownerPassword && options.ownerPassword.trim().length > 0 ? options.ownerPassword : userPassword || `123PDFWORLDOwner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
	if (!userPassword && !options.ownerPassword) throw new Error("Enter a password to lock this PDF.");
	const normalizedBytes = stripLeadingPdfJunk(pdfBytes);
	let pdfDoc;
	if (isPdfEncrypted(normalizedBytes)) {
		const decrypted = await decryptPdfDocumentLosslessly(normalizedBytes, options.existingPassword ?? "");
		if (!decrypted) throw new Error("This PDF is already password-protected. Unlock it first before setting a new password.");
		pdfDoc = decrypted;
	} else pdfDoc = await PDFDocument.load(normalizedBytes, { updateMetadata: false });
	const context = pdfDoc.context;
	const fileId = /* @__PURE__ */ new Uint8Array(16);
	if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(fileId);
	else for (let i = 0; i < 16; i++) fileId[i] = Math.floor(Math.random() * 256);
	const permissions = buildPermissionsFlag(options.permissions);
	const ownerValue = computeOwnerValue(userPassword, ownerPassword);
	const encKey = computeEncryptionKey(userPassword, ownerValue, permissions, fileId);
	const userValue = computeUserValue(encKey, fileId);
	const encryptDict = context.obj({
		Filter: PDFName.of("Standard"),
		V: PDFNumber.of(2),
		R: PDFNumber.of(3),
		Length: PDFNumber.of(128),
		P: PDFNumber.of(permissions),
		O: PDFHexString.of(bytesToHex(ownerValue)),
		U: PDFHexString.of(bytesToHex(userValue))
	});
	const encryptRef = context.register(encryptDict);
	for (const [ref, object] of context.enumerateIndirectObjects()) {
		if (ref === encryptRef || object === encryptDict) continue;
		const updated = encryptPdfObjectInPlace(object, computeObjectKey(encKey, ref.objectNumber, ref.generationNumber), encryptDict);
		if (updated !== object) context.assign(ref, updated);
	}
	const idHex = PDFHexString.of(bytesToHex(fileId));
	const idArray = PDFArray.withContext(context);
	idArray.push(idHex);
	idArray.push(idHex);
	context.trailerInfo.Encrypt = encryptRef;
	context.trailerInfo.ID = idArray;
	return pdfDoc.save({ useObjectStreams: false });
}
/**
* Fast heuristic check for whether raw PDF bytes contain an active /Encrypt trailer entry.
*/
function isPdfEncrypted(pdfBytes) {
	if (!pdfBytes || pdfBytes.length < 32) return false;
	const decoder = new TextDecoder("latin1");
	const tailStart = Math.max(0, pdfBytes.length - 16384);
	const tail = decoder.decode(pdfBytes.subarray(tailStart));
	if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(tail) || /\/Encrypt\s*<</.test(tail)) return true;
	const head = decoder.decode(pdfBytes.subarray(0, Math.min(8192, pdfBytes.length)));
	return /\/Encrypt\s+\d+\s+\d+\s+R/.test(head);
}
function padPasswordBytes(raw) {
	const out = /* @__PURE__ */ new Uint8Array(32);
	const take = Math.min(32, raw.length);
	out.set(raw.subarray(0, take), 0);
	if (take < 32) out.set(PDF_PADDING.subarray(0, 32 - take), take);
	return out;
}
function bytesEqualPrefix(a, b, length) {
	if (a.length < length || b.length < length) return false;
	for (let i = 0; i < length; i++) if (a[i] !== b[i]) return false;
	return true;
}
function containsAsciiToken(haystack, token) {
	const len = token.length;
	if (len === 0 || haystack.length < len) return false;
	const first = token.charCodeAt(0);
	outer: for (let i = 0; i <= haystack.length - len; i++) {
		if (haystack[i] !== first) continue;
		for (let j = 1; j < len; j++) if (haystack[i + j] !== token.charCodeAt(j)) continue outer;
		return true;
	}
	return false;
}
function computeEncryptionKeyV1to4(userPwdBytes, ownerValue, permissions, fileId, revision, keyByteLen, encryptMetadata) {
	const pBytes = /* @__PURE__ */ new Uint8Array(4);
	new DataView(pBytes.buffer).setInt32(0, permissions, true);
	const parts = [
		padPasswordBytes(userPwdBytes),
		ownerValue,
		pBytes,
		fileId
	];
	if (revision >= 4 && !encryptMetadata) parts.push(new Uint8Array([
		255,
		255,
		255,
		255
	]));
	let hash = md5(concatBytes(...parts));
	if (revision >= 3) for (let i = 0; i < 50; i++) hash = md5(hash.subarray(0, keyByteLen));
	return hash.subarray(0, keyByteLen);
}
function verifyUserEncryptionKey(encKey, fileId, revision, expectedU) {
	if (revision === 2) return bytesEqualPrefix(rc4(encKey, PDF_PADDING), expectedU, 32);
	if (revision === 3 || revision === 4) return bytesEqualPrefix(computeUserValue(encKey, fileId), expectedU, 16);
	return false;
}
function recoverUserPwdFromOwner(ownerPwd, ownerValue, revision, keyByteLen) {
	let hash = md5(padPassword(ownerPwd));
	if (revision >= 3) for (let i = 0; i < 50; i++) hash = md5(hash);
	const rc4Key = hash.subarray(0, keyByteLen);
	if (revision === 2) return rc4(rc4Key, ownerValue);
	let data = ownerValue;
	for (let i = 19; i >= 0; i--) {
		const iterKey = new Uint8Array(keyByteLen);
		for (let j = 0; j < keyByteLen; j++) iterKey[j] = rc4Key[j] ^ i;
		data = rc4(iterKey, data);
	}
	return data;
}
async function aes128CbcDecrypt(keyBytes, data) {
	if (data.length < 16) return /* @__PURE__ */ new Uint8Array(0);
	const iv = data.slice(0, 16);
	const cipher = data.slice(16);
	if (cipher.length === 0) return /* @__PURE__ */ new Uint8Array(0);
	if (cipher.length % 16 !== 0) throw new Error("Invalid AES-CBC ciphertext block length.");
	const cryptoKey = await crypto.subtle.importKey("raw", keyBytes.slice(), { name: "AES-CBC" }, false, ["decrypt"]);
	const plainBuf = await crypto.subtle.decrypt({
		name: "AES-CBC",
		iv
	}, cryptoKey, cipher);
	return new Uint8Array(plainBuf);
}
function resolveV4Cipher(context, encryptDict, fieldName) {
	const filterNameObj = encryptDict.lookup(PDFName.of(fieldName));
	const filterName = filterNameObj instanceof PDFName ? filterNameObj.decodeText() : "Identity";
	if (filterName === "Identity") return { cipher: "none" };
	const cfDict = encryptDict.lookup(PDFName.of("CF"));
	if (!(cfDict instanceof PDFDict)) return null;
	const entry = cfDict.lookup(PDFName.of(filterName));
	if (!(entry instanceof PDFDict)) return null;
	const cfmObj = entry.lookup(PDFName.of("CFM"));
	const cfm = cfmObj instanceof PDFName ? cfmObj.decodeText() : "None";
	const lenObj = entry.lookup(PDFName.of("Length"));
	const entryLen = lenObj instanceof PDFNumber ? lenObj.asNumber() : void 0;
	const keyByteLen = entryLen !== void 0 ? entryLen > 32 ? Math.floor(entryLen / 8) : entryLen : void 0;
	if (cfm === "None") return {
		cipher: "none",
		keyByteLen
	};
	if (cfm === "V2") return {
		cipher: "rc4",
		keyByteLen
	};
	if (cfm === "AESV2") return {
		cipher: "aes128",
		keyByteLen
	};
	return null;
}
function isIdentityCryptStream(dict, context) {
	const filter = dict.lookup(PDFName.of("Filter"));
	if (!(filter instanceof PDFName && filter.decodeText() === "Crypt" || filter instanceof PDFArray && filter.size() > 0 && context.lookup(filter.get(0)) instanceof PDFName && context.lookup(filter.get(0)).decodeText() === "Crypt")) return false;
	const parms = dict.lookup(PDFName.of("DecodeParms"));
	const firstParm = parms instanceof PDFArray && parms.size() > 0 ? context.lookup(parms.get(0)) : parms;
	if (!(firstParm instanceof PDFDict)) return true;
	const nameObj = firstParm.lookup(PDFName.of("Name"));
	return !(nameObj instanceof PDFName) || nameObj.decodeText() === "Identity";
}
async function decryptBytesWithCipher(cipher, key, data) {
	if (cipher === "none" || data.length === 0) return data;
	if (cipher === "rc4") return rc4(key, data);
	return aes128CbcDecrypt(key, data);
}
async function decryptPdfObjectInPlace(obj, context, streamKey, stringKey, streamCipher, stringCipher, encryptMetadata, skipDict) {
	if (obj === skipDict) return obj;
	if (obj instanceof PDFString || obj instanceof PDFHexString) {
		if (stringCipher === "none") return obj;
		const plain = await decryptBytesWithCipher(stringCipher, stringKey, obj.asBytes());
		return PDFHexString.of(bytesToHex(plain));
	}
	if (obj instanceof PDFStream) {
		const typeObj = obj.dict.lookup(PDFName.of("Type"));
		const typeName = typeObj instanceof PDFName ? typeObj.decodeText() : "";
		if (typeName === "XRef") return obj;
		const skipStreamBytes = streamCipher === "none" || typeName === "Metadata" && !encryptMetadata || isIdentityCryptStream(obj.dict, context);
		const rawContents = obj.getContents();
		const decryptedContents = skipStreamBytes ? rawContents : await decryptBytesWithCipher(streamCipher, streamKey, rawContents);
		if (!skipStreamBytes) obj.dict.set(PDFName.of("Length"), PDFNumber.of(decryptedContents.length));
		for (const [k, v] of obj.dict.entries()) {
			const replaced = await decryptPdfObjectInPlace(v, context, streamKey, stringKey, streamCipher, stringCipher, encryptMetadata, skipDict);
			if (replaced !== v) obj.dict.set(k, replaced);
		}
		return skipStreamBytes ? obj : PDFRawStream.of(obj.dict, decryptedContents);
	}
	if (obj instanceof PDFArray) {
		for (let i = 0; i < obj.size(); i++) {
			const item = obj.get(i);
			const replaced = await decryptPdfObjectInPlace(item, context, streamKey, stringKey, streamCipher, stringCipher, encryptMetadata, skipDict);
			if (replaced !== item) obj.set(i, replaced);
		}
		return obj;
	}
	if (obj instanceof PDFDict) {
		for (const [k, v] of obj.entries()) {
			const replaced = await decryptPdfObjectInPlace(v, context, streamKey, stringKey, streamCipher, stringCipher, encryptMetadata, skipDict);
			if (replaced !== v) obj.set(k, replaced);
		}
		return obj;
	}
	return obj;
}
function hasValidZlibHeader(data) {
	if (data.length < 2) return true;
	const cmf = data[0];
	const flg = data[1];
	const cm = cmf & 15;
	const cinfo = cmf >> 4;
	return cm === 8 && cinfo <= 7 && (cmf << 8 | flg) % 31 === 0;
}
function isPrimaryFlateStream(dict, context) {
	const filter = dict.lookup(PDFName.of("Filter"));
	if (filter instanceof PDFName) return filter.decodeText() === "FlateDecode";
	if (filter instanceof PDFArray && filter.size() > 0) {
		const first = context.lookup(filter.get(0));
		return first instanceof PDFName && first.decodeText() === "FlateDecode";
	}
	return false;
}
/**
* Loads a PDF into pdf-lib and, if it uses ISO 32000-1 Standard Security Handler encryption
* (V=1/2/4, RC4-40, RC4-128, or AES-128-CBC — including owner/permissions-locked bank PDFs
* with an empty user password), decrypts all streams and strings losslessly in-place so
* `copyPages()`, merging, splitting, and annotation saving never produce blank white pages.
*
* Returns `null` if the PDF uses an unsupported encryption version (e.g. AES-256 V=5 / encrypted
* `/ObjStm`), is structurally damaged, fails post-decryption stream integrity checks, or requires
* a different password so the caller can fall back safely to PDF.js.
*/
async function decryptPdfDocumentLosslessly(pdfBytes, password = "") {
	if (!pdfBytes || pdfBytes.length < 8) return null;
	const normalizedBytes = stripLeadingPdfJunk(pdfBytes);
	let pdfDoc;
	try {
		pdfDoc = await PDFDocument.load(normalizedBytes, {
			ignoreEncryption: true,
			updateMetadata: false
		});
	} catch {
		return null;
	}
	const context = pdfDoc.context;
	const encryptEntry = context.trailerInfo.Encrypt;
	if (!pdfDoc.isEncrypted && !encryptEntry) return pdfDoc;
	if (containsAsciiToken(normalizedBytes, "/ObjStm")) return null;
	const encryptDict = encryptEntry ? context.lookup(encryptEntry) : void 0;
	if (!(encryptDict instanceof PDFDict)) return null;
	const filterObj = encryptDict.lookup(PDFName.of("Filter"));
	if (!(filterObj instanceof PDFName) || filterObj.decodeText() !== "Standard") return null;
	const vObj = encryptDict.lookup(PDFName.of("V"));
	const rObj = encryptDict.lookup(PDFName.of("R"));
	const pObj = encryptDict.lookup(PDFName.of("P"));
	const oObj = encryptDict.lookup(PDFName.of("O"));
	const uObj = encryptDict.lookup(PDFName.of("U"));
	if (!(vObj instanceof PDFNumber) || !(rObj instanceof PDFNumber) || !(pObj instanceof PDFNumber) || !(oObj instanceof PDFString || oObj instanceof PDFHexString) || !(uObj instanceof PDFString || uObj instanceof PDFHexString)) return null;
	const V = vObj.asNumber();
	const R = rObj.asNumber();
	if (V !== 1 && V !== 2 && V !== 4 || R !== 2 && R !== 3 && R !== 4) return null;
	let streamCipher = "rc4";
	let stringCipher = "rc4";
	const lengthObj = encryptDict.lookup(PDFName.of("Length"));
	let keyBits = V === 1 ? 40 : lengthObj instanceof PDFNumber ? lengthObj.asNumber() : 40;
	if (V === 4) {
		const stmRes = resolveV4Cipher(context, encryptDict, "StmF");
		const strRes = resolveV4Cipher(context, encryptDict, "StrF");
		if (!stmRes || !strRes) return null;
		streamCipher = stmRes.cipher;
		stringCipher = strRes.cipher;
		const cfBytes = stmRes.keyByteLen ?? strRes.keyByteLen;
		if (cfBytes && cfBytes >= 5 && cfBytes <= 16) keyBits = cfBytes * 8;
		else if (keyBits < 40) keyBits = 128;
	}
	const keyByteLen = Math.max(5, Math.min(16, Math.floor(keyBits / 8)));
	const permissions = pObj.asNumber();
	const ownerValue = oObj.asBytes();
	const userValue = uObj.asBytes();
	if (ownerValue.length < 32 || userValue.length < 32) return null;
	const encMetaObj = encryptDict.lookup(PDFName.of("EncryptMetadata"));
	const encryptMetadata = encMetaObj instanceof PDFBool ? encMetaObj.asBoolean() : true;
	let fileId = /* @__PURE__ */ new Uint8Array(0);
	const idEntry = context.trailerInfo.ID;
	const idArray = idEntry ? context.lookup(idEntry) : void 0;
	if (idArray instanceof PDFArray && idArray.size() > 0) {
		const firstId = context.lookup(idArray.get(0));
		if (firstId instanceof PDFString || firstId instanceof PDFHexString) fileId = firstId.asBytes();
	}
	const rawPwdBytes = new Uint8Array(password.length);
	for (let i = 0; i < password.length; i++) rawPwdBytes[i] = password.charCodeAt(i) & 255;
	let encKey = computeEncryptionKeyV1to4(rawPwdBytes, ownerValue.subarray(0, 32), permissions, fileId, R, keyByteLen, encryptMetadata);
	if (!verifyUserEncryptionKey(encKey, fileId, R, userValue.subarray(0, 32))) {
		if (password.length > 0) {
			encKey = computeEncryptionKeyV1to4(recoverUserPwdFromOwner(password, ownerValue.subarray(0, 32), R, keyByteLen), ownerValue.subarray(0, 32), permissions, fileId, R, keyByteLen, encryptMetadata);
			if (!verifyUserEncryptionKey(encKey, fileId, R, userValue.subarray(0, 32))) return null;
		} else return null;
	}
	try {
		for (const [ref, object] of context.enumerateIndirectObjects()) {
			if (ref === encryptEntry || object === encryptDict) continue;
			const updated = await decryptPdfObjectInPlace(object, context, computeObjectKey(encKey, ref.objectNumber, ref.generationNumber, streamCipher === "aes128"), computeObjectKey(encKey, ref.objectNumber, ref.generationNumber, stringCipher === "aes128"), streamCipher, stringCipher, encryptMetadata, encryptDict);
			if (updated !== object) {
				if (updated instanceof PDFStream && isPrimaryFlateStream(updated.dict, context)) {
					const decryptedBody = updated.getContents();
					if (decryptedBody.length >= 2 && !hasValidZlibHeader(decryptedBody)) return null;
				}
				context.assign(ref, updated);
			}
		}
		delete context.trailerInfo.Encrypt;
		if (encryptEntry instanceof PDFRef) context.delete(encryptEntry);
		const cleanBytes = await pdfDoc.save({ useObjectStreams: false });
		return await PDFDocument.load(cleanBytes, { updateMetadata: false });
	} catch {
		return null;
	}
}
// src/types/docflowNative.ts
function getDocFlowNative() {
	if (typeof window === "undefined") return null;
	const candidate = window.docflowNative;
	return candidate && candidate.isNativeDesktop ? candidate : null;
}
// src/lib/pdfBrowserCapabilities.ts
function getUploadSizePolicy() {
	const native = getDocFlowNative();
	if (native?.platform === "android") return {
		maxMb: 60,
		maxBytes: 62914560,
		warnMb: 20,
		warnBytes: 20971520,
		maxBatchTotalMb: 120,
		maxBatchTotalBytes: 0x7800000,
		platformLabel: "Android Reader"
	};
	if (native) return {
		maxMb: 250,
		maxBytes: 262144e3,
		warnMb: 80,
		warnBytes: 83886080,
		maxBatchTotalMb: 500,
		maxBatchTotalBytes: 524288e3,
		platformLabel: "Desktop Reader"
	};
	return {
		maxMb: 85,
		maxBytes: 89128960,
		warnMb: 30,
		warnBytes: 31457280,
		maxBatchTotalMb: 180,
		maxBatchTotalBytes: 0xb400000,
		platformLabel: "Browser"
	};
}
function formatFileSizeMb(bytes) {
	if (bytes < 1048576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
	return `${(bytes / 1048576).toFixed(1)} MB`;
}
function validateUploadFileSize(file) {
	const policy = getUploadSizePolicy();
	if (file.size > policy.maxBytes) return {
		ok: false,
		isLarge: true,
		maxMb: policy.maxMb,
		error: `"${file.name}" (${formatFileSizeMb(file.size)}) exceeds the ${policy.maxMb} MB limit. Because 123PDFWORLD is a free, non-server browser PDF service (100% private on your device), we have limited support for high-memory big files. Try splitting or compressing it first, or use 123PDFWORLD Desktop Reader.`
	};
	if (file.size > policy.warnBytes) return {
		ok: true,
		isLarge: true,
		maxMb: policy.maxMb,
		warning: `"${file.name}" (${formatFileSizeMb(file.size)}) is a large file — Smart Low-Memory Mode is automatically enabled for smooth browser performance.`
	};
	return {
		ok: true,
		isLarge: false,
		maxMb: policy.maxMb
	};
}
var docFileHandles = /* @__PURE__ */ new Map();
function registerBrowserFileHandle(docId, handle) {
	docFileHandles.set(docId, handle);
}
function getBrowserFileHandle(docId) {
	return docFileHandles.get(docId);
}
function supportsBrowserFileSystemAccess() {
	if (typeof window === "undefined") return false;
	if (getDocFlowNative()) return false;
	const w = window;
	return typeof w.showOpenFilePicker === "function" && typeof w.showSaveFilePicker === "function";
}
async function openPdfWithBrowserHandle() {
	if (typeof window === "undefined") return null;
	const w = window;
	if (typeof w.showOpenFilePicker !== "function") return null;
	try {
		const handles = await w.showOpenFilePicker({
			multiple: true,
			types: [{
				description: "PDF Documents",
				accept: { "application/pdf": [".pdf"] }
			}]
		});
		const files = [];
		for (const h of handles) files.push(await h.getFile());
		return {
			files,
			handles
		};
	} catch (err) {
		if (err?.name === "AbortError") return null;
		return null;
	}
}
async function savePdfDirectInBrowser(docId, bytes, suggestedFilename, forceSaveAs = false) {
	if (typeof window === "undefined") return {
		saved: false,
		mode: "unsupported"
	};
	const w = window;
	if (typeof w.showSaveFilePicker !== "function") return {
		saved: false,
		mode: "unsupported"
	};
	let handle = !forceSaveAs ? docFileHandles.get(docId) : void 0;
	let mode = handle ? "overwrite" : "save-as";
	try {
		if (handle) {
			if (handle.queryPermission && handle.requestPermission) {
				let perm = await handle.queryPermission({ mode: "readwrite" });
				if (perm !== "granted") perm = await handle.requestPermission({ mode: "readwrite" });
				if (perm !== "granted") {
					handle = void 0;
					mode = "save-as";
				}
			}
		}
		if (!handle) {
			const safeName = suggestedFilename.toLowerCase().endsWith(".pdf") ? suggestedFilename : `${suggestedFilename}.pdf`;
			handle = await w.showSaveFilePicker({
				suggestedName: safeName,
				types: [{
					description: "PDF Document",
					accept: { "application/pdf": [".pdf"] }
				}]
			});
			docFileHandles.set(docId, handle);
			mode = "save-as";
		}
		const writable = await handle.createWritable();
		const copy = new Uint8Array(bytes.byteLength);
		copy.set(bytes);
		await writable.write(new Blob([copy.buffer], { type: "application/pdf" }));
		await writable.close();
		return {
			saved: true,
			mode,
			fileName: handle.name
		};
	} catch (err) {
		if (err?.name === "AbortError") return {
			saved: false,
			mode: "cancelled"
		};
		return {
			saved: false,
			mode: "unsupported"
		};
	}
}
var cachedSystemFontFamilies = null;
function supportsLocalFontAccess() {
	if (typeof window === "undefined") return false;
	return typeof window.queryLocalFonts === "function";
}
function getCachedSystemFonts() {
	return cachedSystemFontFamilies || [];
}
async function loadLocalSystemFonts() {
	if (cachedSystemFontFamilies && cachedSystemFontFamilies.length > 0) return {
		ok: true,
		fonts: cachedSystemFontFamilies
	};
	if (!supportsLocalFontAccess()) return {
		ok: false,
		fonts: [],
		error: "Local Font Access requires Chrome or Edge on desktop. Built-in fonts & Indic Unicode fonts remain available."
	};
	try {
		const raw = await window.queryLocalFonts();
		const seen = /* @__PURE__ */ new Set();
		for (const item of raw) {
			const fam = (item.family || "").trim();
			if (fam && !fam.startsWith("@") && !fam.startsWith(".")) seen.add(fam);
		}
		const sorted = Array.from(seen).sort((a, b) => a.localeCompare(b));
		cachedSystemFontFamilies = sorted;
		return {
			ok: true,
			fonts: sorted
		};
	} catch (err) {
		return {
			ok: false,
			fonts: [],
			error: err instanceof Error ? err.message : "Permission to read system fonts was declined or blocked by the browser."
		};
	}
}
function releaseCanvasMemory(canvas) {
	if (!canvas) return;
	try {
		const ctx = canvas.getContext("2d");
		if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
		canvas.width = 0;
		canvas.height = 0;
	} catch {}
}
function yieldToMainThread() {
	return new Promise((resolve) => {
		if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(() => setTimeout(resolve, 0));
		else setTimeout(resolve, 0);
	});
}
/**
* Computes a memory-safe device pixel ratio for PDF page rendering so 100–500 page
* or 30+ MB PDFs stay crisp without exhausting browser GPU/tab RAM.
*/
function computeSafeRenderDpr(numPages, fileSizeBytes, zoomPct, lowMemoryMode = false) {
	const nativeDpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
	const isHeavyDoc = lowMemoryMode || numPages >= 45 || fileSizeBytes >= 26214400;
	const isHugeDoc = numPages >= 120 || fileSizeBytes >= 52428800;
	let maxDpr = 2;
	if (isHugeDoc) maxDpr = zoomPct > 150 ? 1.15 : 1.25;
	else if (isHeavyDoc) maxDpr = zoomPct > 150 ? 1.35 : 1.5;
	else if (zoomPct > 200) maxDpr = 1.5;
	return Math.max(1, Math.min(nativeDpr, maxDpr));
}
// node_modules/idb/build/index.js
var instanceOfAny = (object, constructors) => constructors.some((c) => object instanceof c);
var idbProxyableTypes;
var cursorAdvanceMethods;
function getIdbProxyableTypes() {
	return idbProxyableTypes || (idbProxyableTypes = [
		IDBIndex,
		IDBObjectStore,
		IDBCursor,
		IDBDatabase,
		IDBTransaction
	]);
}
function getCursorAdvanceMethods() {
	return cursorAdvanceMethods || (cursorAdvanceMethods = [
		"advance",
		"continue",
		"continuePrimaryKey"
	].map((method) => IDBCursor.prototype[method]));
}
var transactionDoneMap = /* @__PURE__ */ new WeakMap();
var transformCache = /* @__PURE__ */ new WeakMap();
var reverseTransformCache = /* @__PURE__ */ new WeakMap();
function promisifyRequest(request) {
	const promise = new Promise((resolve, reject) => {
		const unlisten = () => {
			request.removeEventListener("success", success);
			request.removeEventListener("error", error);
		};
		const success = () => {
			resolve(wrap(request.result));
			unlisten();
		};
		const error = () => {
			reject(request.error);
			unlisten();
		};
		request.addEventListener("success", success);
		request.addEventListener("error", error);
	});
	reverseTransformCache.set(promise, request);
	return promise;
}
function cacheDonePromiseForTransaction(tx) {
	if (transactionDoneMap.has(tx)) return;
	const done = new Promise((resolve, reject) => {
		const unlisten = () => {
			tx.removeEventListener("complete", complete);
			tx.removeEventListener("error", error);
			tx.removeEventListener("abort", error);
		};
		const complete = () => {
			resolve();
			unlisten();
		};
		const error = () => {
			reject(tx.error || new DOMException("AbortError", "AbortError"));
			unlisten();
		};
		tx.addEventListener("complete", complete);
		tx.addEventListener("error", error);
		tx.addEventListener("abort", error);
	});
	transactionDoneMap.set(tx, done);
}
var idbProxyTraps = {
	get(target, prop, receiver) {
		if (target instanceof IDBTransaction) {
			if (prop === "done") return transactionDoneMap.get(target);
			if (prop === "store") return receiver.objectStoreNames[1] ? void 0 : receiver.objectStore(receiver.objectStoreNames[0]);
		}
		return wrap(target[prop]);
	},
	set(target, prop, value) {
		target[prop] = value;
		return true;
	},
	has(target, prop) {
		if (target instanceof IDBTransaction && (prop === "done" || prop === "store")) return true;
		return prop in target;
	}
};
function replaceTraps(callback) {
	idbProxyTraps = callback(idbProxyTraps);
}
function wrapFunction(func) {
	if (getCursorAdvanceMethods().includes(func)) return function(...args) {
		func.apply(unwrap(this), args);
		return wrap(this.request);
	};
	return function(...args) {
		return wrap(func.apply(unwrap(this), args));
	};
}
function transformCachableValue(value) {
	if (typeof value === "function") return wrapFunction(value);
	if (value instanceof IDBTransaction) cacheDonePromiseForTransaction(value);
	if (instanceOfAny(value, getIdbProxyableTypes())) return new Proxy(value, idbProxyTraps);
	return value;
}
function wrap(value) {
	if (value instanceof IDBRequest) return promisifyRequest(value);
	if (transformCache.has(value)) return transformCache.get(value);
	const newValue = transformCachableValue(value);
	if (!Object.is(newValue, value)) {
		transformCache.set(value, newValue);
		reverseTransformCache.set(newValue, value);
	}
	return newValue;
}
var unwrap = (value) => reverseTransformCache.get(value);
/**
* Open a database.
*
* @param name Name of the database.
* @param version Schema version.
* @param callbacks Additional callbacks.
*/
function openDB(name, version, { blocked, upgrade, blocking, terminated } = {}) {
	const request = indexedDB.open(name, version);
	const openPromise = wrap(request);
	if (upgrade) request.addEventListener("upgradeneeded", (event) => {
		upgrade(wrap(request.result), event.oldVersion, event.newVersion, wrap(request.transaction), event);
	});
	if (blocked) request.addEventListener("blocked", (event) => blocked(event.oldVersion, event.newVersion, event));
	openPromise.then((db) => {
		if (terminated) db.addEventListener("close", () => terminated());
		if (blocking) db.addEventListener("versionchange", (event) => blocking(event.oldVersion, event.newVersion, event));
	}).catch(() => {});
	return openPromise;
}
var readMethods = [
	"get",
	"getKey",
	"getAll",
	"getAllKeys",
	"count"
];
var writeMethods = [
	"put",
	"add",
	"delete",
	"clear"
];
var cachedMethods = {};
function getMethod(target, prop) {
	if (!(target instanceof IDBDatabase && !(prop in target) && typeof prop === "string")) return;
	if (cachedMethods[prop]) return cachedMethods[prop];
	const targetFuncName = prop.replace(/FromIndex$/, "");
	const useIndex = prop !== targetFuncName;
	const isWrite = writeMethods.includes(targetFuncName);
	if (!(targetFuncName in (useIndex ? IDBIndex : IDBObjectStore).prototype) || !(isWrite || readMethods.includes(targetFuncName))) return;
	const method = async function(storeName, ...args) {
		const tx = this.transaction(storeName, isWrite ? "readwrite" : "readonly");
		let target = tx.store;
		if (useIndex) target = target.index(args.shift());
		return (await Promise.all([target[targetFuncName](...args), isWrite && tx.done]))[0];
	};
	return cachedMethods[prop] = method;
}
replaceTraps((oldTraps) => ({
	...oldTraps,
	get: (target, prop, receiver) => getMethod(target, prop) || oldTraps.get(target, prop, receiver),
	has: (target, prop) => !!getMethod(target, prop) || oldTraps.has(target, prop)
}));
var advanceMethodProps = [
	"advance",
	"continue",
	"continuePrimaryKey"
];
var methodMap = {};
var advanceResults = /* @__PURE__ */ new WeakMap();
var ittrProxiedCursorToOriginalProxy = /* @__PURE__ */ new WeakMap();
var cursorIteratorTraps = { get(target, prop) {
	if (!advanceMethodProps.includes(prop)) return target[prop];
	let cachedFunc = methodMap[prop];
	if (!cachedFunc) cachedFunc = methodMap[prop] = function(...args) {
		advanceResults.set(this, ittrProxiedCursorToOriginalProxy.get(this)[prop](...args));
	};
	return cachedFunc;
} };
async function* iterate(...args) {
	let cursor = this;
	if (!(cursor instanceof IDBCursor)) cursor = await cursor.openCursor(...args);
	if (!cursor) return;
	cursor = cursor;
	const proxiedCursor = new Proxy(cursor, cursorIteratorTraps);
	ittrProxiedCursorToOriginalProxy.set(proxiedCursor, cursor);
	reverseTransformCache.set(proxiedCursor, unwrap(cursor));
	while (cursor) {
		yield proxiedCursor;
		cursor = await (advanceResults.get(proxiedCursor) || cursor.continue());
		advanceResults.delete(proxiedCursor);
	}
}
function isIteratorProp(target, prop) {
	return prop === Symbol.asyncIterator && instanceOfAny(target, [
		IDBIndex,
		IDBObjectStore,
		IDBCursor
	]) || prop === "iterate" && instanceOfAny(target, [IDBIndex, IDBObjectStore]);
}
replaceTraps((oldTraps) => ({
	...oldTraps,
	get(target, prop, receiver) {
		if (isIteratorProp(target, prop)) return iterate;
		return oldTraps.get(target, prop, receiver);
	},
	has(target, prop) {
		return isIteratorProp(target, prop) || oldTraps.has(target, prop);
	}
}));
// src/lib/indexedDb.ts
var dbPromise = null;
function getDb() {
	if (!dbPromise) dbPromise = openDB("docflow_offline_db", 1, {
		upgrade(db) {
			if (!db.objectStoreNames.contains("documents")) db.createObjectStore("documents", { keyPath: "id" });
			if (!db.objectStoreNames.contains("pdfs")) db.createObjectStore("pdfs", { keyPath: "docId" });
			if (!db.objectStoreNames.contains("folders")) db.createObjectStore("folders", { keyPath: "id" });
			if (!db.objectStoreNames.contains("annotations")) db.createObjectStore("annotations", { keyPath: "id" }).createIndex("by-doc", "docId");
			if (!db.objectStoreNames.contains("syncQueue")) db.createObjectStore("syncQueue", { keyPath: "id" });
		},
		terminated() {
			dbPromise = null;
		}
	}).catch((err) => {
		dbPromise = null;
		throw err;
	});
	return dbPromise;
}
async function idbGetAllDocuments() {
	return (await (await getDb()).getAll("documents")).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}
async function idbPutDocument(docItem) {
	await (await getDb()).put("documents", docItem);
}
async function idbDeleteDocument(id) {
	const tx = (await getDb()).transaction([
		"documents",
		"pdfs",
		"annotations"
	], "readwrite");
	await tx.objectStore("documents").delete(id);
	await tx.objectStore("pdfs").delete(id);
	let cursor = await tx.objectStore("annotations").index("by-doc").openCursor(id);
	while (cursor) {
		await cursor.delete();
		cursor = await cursor.continue();
	}
	await tx.done;
}
async function idbSavePdfBytes(docId, bytes) {
	if (!bytes || bytes.byteLength === 0) throw new Error("Cannot save an empty PDF document.");
	const db = await getDb();
	const copy = new Uint8Array(bytes.byteLength);
	copy.set(bytes);
	try {
		await db.put("pdfs", {
			docId,
			bytes: copy.buffer,
			updatedAtMs: Date.now()
		});
	} catch (err) {
		if ((err?.name || "") === "QuotaExceededError" || /quota/i.test(String(err))) throw new Error("Browser storage is full. Delete unused documents from your Library or free up disk space and try again.");
		throw err;
	}
}
async function idbGetPdfBytes(docId) {
	const record = await (await getDb()).get("pdfs", docId);
	if (!record || !(record.bytes instanceof ArrayBuffer) || record.bytes.byteLength === 0) return null;
	return new Uint8Array(record.bytes);
}
async function idbGetAllFolders() {
	return (await (await getDb()).getAll("folders")).sort((a, b) => a.name.localeCompare(b.name));
}
async function idbPutFolder(folder) {
	await (await getDb()).put("folders", folder);
}
async function idbDeleteFolder(id) {
	await (await getDb()).delete("folders", id);
}
async function idbGetAnnotationsForDoc(docId) {
	return (await getDb()).getAllFromIndex("annotations", "by-doc", docId);
}
async function idbReplaceAnnotationsForDoc(docId, items) {
	const tx = (await getDb()).transaction("annotations", "readwrite");
	let cursor = await tx.store.index("by-doc").openCursor(docId);
	while (cursor) {
		await cursor.delete();
		cursor = await cursor.continue();
	}
	for (const item of items) await tx.store.put(item);
	await tx.done;
}
function getWebDeviceId() {
	return "chrome-extension-offline";
}
async function pullDriveWorkspace() {
	return {
		documents: [],
		folders: [],
		devices: [],
		annotationsByDoc: {}
	};
}
async function uploadNewDocumentToDrive() {
	return null;
}
async function overwriteDocumentInDrive() {
	return null;
}
async function downloadDocumentBlobFromDrive() {
	return null;
}
async function deleteDocumentFromDrive() {}
async function backfillLocalPdfsToDrive() {
	return 0;
}
async function saveWorkspaceIndexToDrive() {}
// src/components/ErrorBoundary.tsx
var import_jsx_dev_runtime = require_jsx_dev_runtime();
var _jsxFileName$14 = "/app/applet/src/components/ErrorBoundary.tsx";
var ErrorBoundary = class extends import_react.Component {
	constructor(..._args) {
		super(..._args);
		this.state = {
			hasError: false,
			message: ""
		};
	}
	static getDerivedStateFromError(error) {
		let readable = error.message || "An unexpected error occurred.";
		try {
			const parsed = JSON.parse(readable);
			if (parsed && typeof parsed.error === "string") readable = `${parsed.error} (${parsed.operationType || "operation"} on ${parsed.path || "database"})`;
		} catch {}
		return {
			hasError: true,
			message: readable
		};
	}
	componentDidCatch(error, info) {
		console.error("DocFlow ErrorBoundary:", error, info);
	}
	render() {
		if (this.state.hasError) return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
			className: "min-h-screen bg-slate-50 flex items-center justify-center p-6",
			children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center gap-3 text-red-600",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(TriangleAlert, { className: "w-6 h-6 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$14,
							lineNumber: 42,
							columnNumber: 15
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
							className: "text-lg font-semibold text-slate-900",
							children: "Something went wrong"
						}, void 0, false, {
							fileName: _jsxFileName$14,
							lineNumber: 43,
							columnNumber: 15
						}, this)]
					}, void 0, true, {
						fileName: _jsxFileName$14,
						lineNumber: 41,
						columnNumber: 13
					}, this),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
						className: "text-sm text-slate-600 leading-relaxed break-words",
						children: this.state.message
					}, void 0, false, {
						fileName: _jsxFileName$14,
						lineNumber: 45,
						columnNumber: 13
					}, this),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: () => this.setState({
							hasError: false,
							message: ""
						}),
						className: "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(RotateCcw, { className: "w-4 h-4" }, void 0, false, {
							fileName: _jsxFileName$14,
							lineNumber: 51,
							columnNumber: 15
						}, this), "Reload workspace"]
					}, void 0, true, {
						fileName: _jsxFileName$14,
						lineNumber: 46,
						columnNumber: 13
					}, this)
				]
			}, void 0, true, {
				fileName: _jsxFileName$14,
				lineNumber: 40,
				columnNumber: 11
			}, this)
		}, void 0, false, {
			fileName: _jsxFileName$14,
			lineNumber: 39,
			columnNumber: 9
		}, this);
		return this.props.children;
	}
};
// \0stub:src/components/GoogleAdSlot.tsx
function GoogleAdSlot() {
	return null;
}
// src/assets/images/icon_3d_library_home_1798047756172.jpg
var icon_3d_library_home_1798047756172_default = new URL("icon_3d_library_home_1798047756172-ChD6YNvF.jpg", import.meta.url).href;
// src/assets/images/icon_3d_viewer_editor_1798047757484.jpg
var icon_3d_viewer_editor_1798047757484_default = new URL("icon_3d_viewer_editor_1798047757484-CHFGuXmm.jpg", import.meta.url).href;
// src/assets/images/icon_3d_camera_scanner_1798047759017.jpg
var icon_3d_camera_scanner_1798047759017_default = new URL("icon_3d_camera_scanner_1798047759017-C5TWmb3r.jpg", import.meta.url).href;
// src/assets/images/icon_3d_organize_compress_1798047757601.jpg
var icon_3d_organize_compress_1798047757601_default = new URL("icon_3d_organize_compress_1798047757601-BNqjysnB.jpg", import.meta.url).href;
// src/assets/images/icon_3d_ocr_convert_1798047760446.jpg
var icon_3d_ocr_convert_1798047760446_default = new URL("icon_3d_ocr_convert_1798047760446-sVAVUZDr.jpg", import.meta.url).href;
// src/assets/images/icon_3d_tools_suite_1798047763389.jpg
var icon_3d_tools_suite_1798047763389_default = new URL("icon_3d_tools_suite_1798047763389-TMQAtvKG.jpg", import.meta.url).href;
// src/components/Cartoon3DIcon.tsx
var _jsxFileName$13 = "/app/applet/src/components/Cartoon3DIcon.tsx";
var IMAGE_ICON_MAP = {
	library: {
		src: icon_3d_library_home_1798047756172_default,
		alt: "My PDFs Library",
		ring: "ring-blue-200/90 dark:ring-blue-400/40"
	},
	viewer: {
		src: icon_3d_viewer_editor_1798047757484_default,
		alt: "PDF Viewer, Editor and Read Aloud",
		ring: "ring-emerald-200/90 dark:ring-emerald-400/40"
	},
	scanner: {
		src: icon_3d_camera_scanner_1798047759017_default,
		alt: "Smart Camera and Hardware Scanner",
		ring: "ring-cyan-200/90 dark:ring-cyan-400/40"
	},
	organizer: {
		src: icon_3d_organize_compress_1798047757601_default,
		alt: "Organize, Merge, Split and Compress PDF",
		ring: "ring-purple-200/90 dark:ring-purple-400/40"
	},
	ocr: {
		src: icon_3d_ocr_convert_1798047760446_default,
		alt: "AI OCR and Word Excel PowerPoint Converter",
		ring: "ring-amber-200/90 dark:ring-amber-400/40"
	},
	tools: {
		src: icon_3d_tools_suite_1798047763389_default,
		alt: "All PDF Tools, Sign and Lock",
		ring: "ring-rose-200/90 dark:ring-rose-400/40"
	}
};
var SIZE_CLASSES = {
	xs: "w-5 h-5 rounded-md",
	sm: "w-6 h-6 rounded-lg",
	md: "w-8 h-8 rounded-[10px]",
	lg: "w-11 h-11 rounded-xl",
	xl: "w-14 h-14 sm:w-16 sm:h-16 rounded-2xl"
};
var renderCartoonSvg = (name) => {
	switch (name) {
		case "demo": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-demo",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "0%",
							stopColor: "#818cf8"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 102,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "55%",
							stopColor: "#6366f1"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 103,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "100%",
							stopColor: "#4338ca"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 104,
							columnNumber: 15
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 101,
					columnNumber: 13
				}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-demo-shine",
					x1: "0",
					y1: "0",
					x2: "0",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#ffffff",
						stopOpacity: "0.65"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 107,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#ffffff",
						stopOpacity: "0"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 108,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 106,
					columnNumber: 13
				}, void 0)] }, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 100,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "url(#c3d-demo)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 111,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ellipse", {
					cx: "20",
					cy: "10",
					rx: "12",
					ry: "4",
					fill: "url(#c3d-demo-shine)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 112,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M16 13.5 C16 12.1 17.5 11.3 18.7 12.1 L28.2 18.4 C29.3 19.1 29.3 20.9 28.2 21.6 L18.7 27.9 C17.5 28.7 16 27.9 16 26.5 Z",
					fill: "#ffffff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 113,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "31",
					cy: "10",
					r: "3.2",
					fill: "#fbbf24"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 117,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 99,
			columnNumber: 9
		}, void 0);
		case "donate": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-heart",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "0%",
							stopColor: "#fda4af"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 126,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "45%",
							stopColor: "#f43f5e"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 127,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "100%",
							stopColor: "#be123c"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 128,
							columnNumber: 15
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 125,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 124,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#fff1f2"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 131,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M20 31.5 C19.4 31.5 9.2 24.4 9.2 16.5 C9.2 12.5 12.3 9.5 16 9.5 C18.1 9.5 19.4 10.7 20 12.1 C20.6 10.7 21.9 9.5 24 9.5 C27.7 9.5 30.8 12.5 30.8 16.5 C30.8 24.4 20.6 31.5 20 31.5 Z",
					fill: "url(#c3d-heart)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 132,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ellipse", {
					cx: "14.5",
					cy: "14.2",
					rx: "2.4",
					ry: "1.4",
					transform: "rotate(-25 14.5 14.2)",
					fill: "#ffffff",
					fillOpacity: "0.7"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 136,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "29.5",
					cy: "10.5",
					r: "2.2",
					fill: "#fbbf24"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 137,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 123,
			columnNumber: 9
		}, void 0);
		case "reader": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-book-l",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#38bdf8"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 146,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#2563eb"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 147,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 145,
					columnNumber: 13
				}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-book-r",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#60a5fa"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 150,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#1d4ed8"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 151,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 149,
					columnNumber: 13
				}, void 0)] }, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 144,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#eff6ff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 154,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M8 12 C12 10 17 10.5 20 13.5 L20 29.5 C17 27 12 26.5 8 28 Z",
					fill: "url(#c3d-book-l)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 155,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M32 12 C28 10 23 10.5 20 13.5 L20 29.5 C23 27 28 26.5 32 28 Z",
					fill: "url(#c3d-book-r)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 156,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M11 15.5 H17 M11 19 H17 M11 22.5 H16",
					stroke: "#ffffff",
					strokeWidth: "1.9",
					strokeLinecap: "round",
					opacity: "0.9"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 157,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M23 15.5 H29 M23 19 H29 M23 22.5 H28",
					stroke: "#ffffff",
					strokeWidth: "1.9",
					strokeLinecap: "round",
					opacity: "0.9"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 158,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "20",
					cy: "10.5",
					r: "2.6",
					fill: "#fbbf24"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 159,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 143,
			columnNumber: 9
		}, void 0);
		case "bell":
		case "bell-off": {
			const active = name === "bell";
			return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
				viewBox: "0 0 40 40",
				className: "w-full h-full",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
						id: "c3d-bell",
						x1: "0",
						y1: "0",
						x2: "1",
						y2: "1",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
								offset: "0%",
								stopColor: active ? "#fde047" : "#cbd5e1"
							}, void 0, false, {
								fileName: _jsxFileName$13,
								lineNumber: 170,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
								offset: "55%",
								stopColor: active ? "#f59e0b" : "#94a3b8"
							}, void 0, false, {
								fileName: _jsxFileName$13,
								lineNumber: 171,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
								offset: "100%",
								stopColor: active ? "#d97706" : "#64748b"
							}, void 0, false, {
								fileName: _jsxFileName$13,
								lineNumber: 172,
								columnNumber: 15
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName$13,
						lineNumber: 169,
						columnNumber: 13
					}, void 0) }, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 168,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
						x: "3",
						y: "4",
						width: "34",
						height: "32",
						rx: "11",
						fill: active ? "#fefce8" : "#f1f5f9"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 175,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
						cx: "20",
						cy: "30",
						r: "3.4",
						fill: active ? "#b45309" : "#475569"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 176,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						d: "M20 8 C14.5 8 11.5 12 11.5 17.5 L11.5 22 L8.8 25.6 C8.3 26.3 8.8 27.3 9.7 27.3 L30.3 27.3 C31.2 27.3 31.7 26.3 31.2 25.6 L28.5 22 L28.5 17.5 C28.5 12 25.5 8 20 8 Z",
						fill: "url(#c3d-bell)"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 177,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ellipse", {
						cx: "16.5",
						cy: "14",
						rx: "2.3",
						ry: "3.8",
						transform: "rotate(-15 16.5 14)",
						fill: "#ffffff",
						fillOpacity: "0.6"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 181,
						columnNumber: 11
					}, void 0),
					active ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
						cx: "30",
						cy: "11",
						r: "4",
						fill: "#ef4444",
						stroke: "#ffffff",
						strokeWidth: "1.6"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 183,
						columnNumber: 13
					}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						d: "M11 11 L29 29",
						stroke: "#ef4444",
						strokeWidth: "2.8",
						strokeLinecap: "round"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 185,
						columnNumber: 13
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$13,
				lineNumber: 167,
				columnNumber: 9
			}, void 0);
		}
		case "globe": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("radialGradient", {
					id: "c3d-earth",
					cx: "35%",
					cy: "30%",
					r: "70%",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "0%",
							stopColor: "#7dd3fc"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 196,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "55%",
							stopColor: "#0284c7"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 197,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "100%",
							stopColor: "#1e3a8a"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 198,
							columnNumber: 15
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 195,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 194,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "20",
					cy: "20",
					r: "15.5",
					fill: "url(#c3d-earth)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 201,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M11 15 C13 12 18 11 20 14 C22 17 17 19 16 22 C15 25 19 28 16 30 C12 29 9 23 11 15 Z",
					fill: "#4ade80"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 202,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M24 11 C28 12 31 16 30 21 C29 25 25 26 24 23 C23 20 26 17 24 14 Z",
					fill: "#34d399"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 206,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ellipse", {
					cx: "14.5",
					cy: "12",
					rx: "4.5",
					ry: "2.2",
					transform: "rotate(-28 14.5 12)",
					fill: "#ffffff",
					fillOpacity: "0.55"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 210,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 193,
			columnNumber: 9
		}, void 0);
		case "sun": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("radialGradient", {
					id: "c3d-sun",
					cx: "35%",
					cy: "32%",
					r: "68%",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "0%",
							stopColor: "#fef08a"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 219,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "55%",
							stopColor: "#fbbf24"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 220,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "100%",
							stopColor: "#ea580c"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 221,
							columnNumber: 15
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 218,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 217,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("g", {
					stroke: "#f59e0b",
					strokeWidth: "3.2",
					strokeLinecap: "round",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "20",
							y1: "4.5",
							x2: "20",
							y2: "8.5"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 225,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "20",
							y1: "31.5",
							x2: "20",
							y2: "35.5"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 226,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "4.5",
							y1: "20",
							x2: "8.5",
							y2: "20"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 227,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "31.5",
							y1: "20",
							x2: "35.5",
							y2: "20"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 228,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "9",
							y1: "9",
							x2: "11.8",
							y2: "11.8"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 229,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "28.2",
							y1: "28.2",
							x2: "31",
							y2: "31"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 230,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "31",
							y1: "9",
							x2: "28.2",
							y2: "11.8"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 231,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("line", {
							x1: "11.8",
							y1: "28.2",
							x2: "9",
							y2: "31"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 232,
							columnNumber: 13
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 224,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "20",
					cy: "20",
					r: "9.5",
					fill: "url(#c3d-sun)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 234,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ellipse", {
					cx: "16.8",
					cy: "16.2",
					rx: "3.2",
					ry: "1.8",
					transform: "rotate(-30 16.8 16.2)",
					fill: "#ffffff",
					fillOpacity: "0.7"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 235,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 216,
			columnNumber: 9
		}, void 0);
		case "moon": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-moon",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "0%",
							stopColor: "#fef08a"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 244,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "55%",
							stopColor: "#facc15"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 245,
							columnNumber: 15
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
							offset: "100%",
							stopColor: "#eab308"
						}, void 0, false, {
							fileName: _jsxFileName$13,
							lineNumber: 246,
							columnNumber: 15
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 243,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 242,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#1e293b"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 249,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M26.5 24.5 C21 25.5 16 21 16.5 15.2 C16.8 12.6 18 10.5 19.7 9 C13.5 9.6 9.5 15 10.5 21.4 C11.4 27 16.8 31 22.7 30 C25.7 29.5 28.1 27.6 29.5 25.1 C28.5 24.9 27.5 24.3 26.5 24.5 Z",
					fill: "url(#c3d-moon)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 250,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "27.5",
					cy: "13",
					r: "2",
					fill: "#38bdf8"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 254,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "23.5",
					cy: "16.5",
					r: "1.3",
					fill: "#ffffff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 255,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 241,
			columnNumber: 9
		}, void 0);
		case "monitor": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-mon",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#60a5fa"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 264,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#4f46e5"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 265,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 263,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 262,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "5",
					y: "7",
					width: "30",
					height: "21",
					rx: "5",
					fill: "#1e293b"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 268,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "7.5",
					y: "9.5",
					width: "25",
					height: "16",
					rx: "3",
					fill: "url(#c3d-mon)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 269,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "16.5",
					y: "28",
					width: "7",
					height: "3.5",
					rx: "1",
					fill: "#64748b"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 270,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "12",
					y: "31",
					width: "16",
					height: "3",
					rx: "1.5",
					fill: "#475569"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 271,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "14",
					cy: "15.5",
					r: "2.2",
					fill: "#fde047"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 272,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M18 18 L24 13 L29 19",
					stroke: "#ffffff",
					strokeWidth: "2.2",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 273,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 261,
			columnNumber: 9
		}, void 0);
		case "apps": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-lap",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#38bdf8"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 282,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#2563eb"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 283,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 281,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 280,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "6",
					y: "8",
					width: "28",
					height: "19",
					rx: "4.5",
					fill: "url(#c3d-lap)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 286,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "9",
					y: "11",
					width: "22",
					height: "13",
					rx: "2.5",
					fill: "#e0f2fe"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 287,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M3 28.5 C3 27.4 3.9 26.5 5 26.5 H35 C36.1 26.5 37 27.4 37 28.5 C37 30.4 35.4 32 33.5 32 H6.5 C4.6 32 3 30.4 3 28.5 Z",
					fill: "#1d4ed8"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 288,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "20",
					cy: "17.5",
					r: "3.4",
					fill: "#10b981"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 289,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M18.6 17.5 L19.6 18.6 L21.7 16.4",
					stroke: "#ffffff",
					strokeWidth: "1.8",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 290,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 279,
			columnNumber: 9
		}, void 0);
		case "sync":
		case "drive": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-cloud",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#34d399"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 300,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#059669"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 301,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 299,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 298,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#ecfdf5"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 304,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M13 27.5 H27.5 C30.5 27.5 32.8 25.3 32.8 22.4 C32.8 19.7 30.8 17.5 28.2 17.2 C27.4 13.1 23.8 10.2 19.5 10.2 C15.4 10.2 12 13 11.1 16.8 C8.5 17.4 6.8 19.6 6.8 22.3 C6.8 25.2 9.4 27.5 13 27.5 Z",
					fill: "url(#c3d-cloud)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 305,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M17 21 L20 18 L23 21 M20 18 V24.5",
					stroke: "#ffffff",
					strokeWidth: "2.2",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 309,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 297,
			columnNumber: 9
		}, void 0);
		case "traffic": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#eff6ff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 316,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "9",
					y: "21",
					width: "6",
					height: "10",
					rx: "2.5",
					fill: "#38bdf8"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 317,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "17",
					y: "15",
					width: "6",
					height: "16",
					rx: "2.5",
					fill: "#3b82f6"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 318,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "25",
					y: "10",
					width: "6",
					height: "21",
					rx: "2.5",
					fill: "#6366f1"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 319,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 315,
			columnNumber: 9
		}, void 0);
		case "signout": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#f1f5f9"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 326,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "9",
					y: "10",
					width: "13",
					height: "20",
					rx: "3.5",
					fill: "#64748b"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 327,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M18 20 H30 M26 15 L31 20 L26 25",
					stroke: "#ef4444",
					strokeWidth: "3.2",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 328,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 325,
			columnNumber: 9
		}, void 0);
		case "upload": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-up",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#fde047"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 337,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#f59e0b"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 338,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 336,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 335,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "4",
					y: "4",
					width: "32",
					height: "32",
					rx: "10",
					fill: "rgba(255,255,255,0.2)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 341,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M20 9 L29 18.5 H23.5 V26.5 H16.5 V18.5 H11 Z",
					fill: "url(#c3d-up)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 342,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "10",
					y: "29",
					width: "20",
					height: "3.6",
					rx: "1.8",
					fill: "#ffffff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 343,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 334,
			columnNumber: 9
		}, void 0);
		case "blank": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
				x: "8",
				y: "5",
				width: "24",
				height: "30",
				rx: "5.5",
				fill: "#dbeafe",
				stroke: "#3b82f6",
				strokeWidth: "2"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 350,
				columnNumber: 11
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
				d: "M20 14 V26 M14 20 H26",
				stroke: "#2563eb",
				strokeWidth: "3.2",
				strokeLinecap: "round"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 351,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 349,
			columnNumber: 9
		}, void 0);
		case "url": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#ecfeff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 358,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M16.5 23.5 L23.5 16.5",
					stroke: "#0891b2",
					strokeWidth: "3.2",
					strokeLinecap: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 359,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "8",
					y: "18",
					width: "13",
					height: "10",
					rx: "5",
					transform: "rotate(-45 14.5 23)",
					fill: "none",
					stroke: "#06b6d4",
					strokeWidth: "3"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 360,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "19",
					y: "12",
					width: "13",
					height: "10",
					rx: "5",
					transform: "rotate(-45 25.5 17)",
					fill: "none",
					stroke: "#2563eb",
					strokeWidth: "3"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 361,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 357,
			columnNumber: 9
		}, void 0);
		case "audio": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-aud",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#34d399"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 370,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#059669"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 371,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 369,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 368,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "url(#c3d-aud)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 374,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M11 22 C11 15 15 11 20 11 C25 11 29 15 29 22",
					fill: "none",
					stroke: "#ffffff",
					strokeWidth: "3",
					strokeLinecap: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 375,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "8.5",
					y: "20",
					width: "5.5",
					height: "9.5",
					rx: "2.7",
					fill: "#fef08a"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 376,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "26",
					y: "20",
					width: "5.5",
					height: "9.5",
					rx: "2.7",
					fill: "#fef08a"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 377,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 367,
			columnNumber: 9
		}, void 0);
		case "edit": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("defs", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("linearGradient", {
					id: "c3d-pen",
					x1: "0",
					y1: "0",
					x2: "1",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "0%",
						stopColor: "#fbbf24"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 386,
						columnNumber: 15
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("stop", {
						offset: "100%",
						stopColor: "#ea580c"
					}, void 0, false, {
						fileName: _jsxFileName$13,
						lineNumber: 387,
						columnNumber: 15
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$13,
					lineNumber: 385,
					columnNumber: 13
				}, void 0) }, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 384,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "3",
					y: "4",
					width: "34",
					height: "32",
					rx: "11",
					fill: "#fff7ed"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 390,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M12 28 L14 20 L25 9 L31 15 L20 26 Z",
					fill: "url(#c3d-pen)"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 391,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M25 9 L31 15 L28.5 17.5 L22.5 11.5 Z",
					fill: "#fb7185"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 392,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M12 28 L16.2 26.8 L13.2 23.8 Z",
					fill: "#1e293b"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 393,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 383,
			columnNumber: 9
		}, void 0);
		case "word": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
				x: "4",
				y: "4",
				width: "32",
				height: "32",
				rx: "10",
				fill: "#2563eb"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 400,
				columnNumber: 11
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
				d: "M11 13 L15 27 L20 17 L25 27 L29 13",
				fill: "none",
				stroke: "#ffffff",
				strokeWidth: "3.2",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 401,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 399,
			columnNumber: 9
		}, void 0);
		case "excel": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
				x: "4",
				y: "4",
				width: "32",
				height: "32",
				rx: "10",
				fill: "#16a34a"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 408,
				columnNumber: 11
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
				d: "M13 13 L27 27 M27 13 L13 27",
				stroke: "#ffffff",
				strokeWidth: "3.4",
				strokeLinecap: "round"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 409,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 407,
			columnNumber: 9
		}, void 0);
		case "ppt": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
				x: "4",
				y: "4",
				width: "32",
				height: "32",
				rx: "10",
				fill: "#ea580c"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 416,
				columnNumber: 11
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
				d: "M14 27 V13 H22 C25 13 27 15 27 17.5 C27 20 25 22 22 22 H14",
				fill: "none",
				stroke: "#ffffff",
				strokeWidth: "3.2",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 417,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 415,
			columnNumber: 9
		}, void 0);
		case "image": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "4",
					y: "5",
					width: "32",
					height: "30",
					rx: "9",
					fill: "#8b5cf6"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 424,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "14.5",
					cy: "14.5",
					r: "3.2",
					fill: "#fde047"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 425,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M9 28 L17 19 L23 25 L27 21 L32 28 Z",
					fill: "#c4b5fd"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 426,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 423,
			columnNumber: 9
		}, void 0);
		case "merge": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "6",
					y: "10",
					width: "18",
					height: "22",
					rx: "4",
					fill: "#60a5fa"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 433,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "16",
					y: "7",
					width: "18",
					height: "22",
					rx: "4",
					fill: "#f43f5e"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 434,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M21 15 H29 M21 19 H29 M21 23 H26",
					stroke: "#ffffff",
					strokeWidth: "2.2",
					strokeLinecap: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 435,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 432,
			columnNumber: 9
		}, void 0);
		case "split": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "4",
					y: "4",
					width: "32",
					height: "32",
					rx: "10",
					fill: "#fce7f3"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 442,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "14",
					cy: "27",
					r: "4.5",
					fill: "none",
					stroke: "#db2777",
					strokeWidth: "2.8"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 443,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
					cx: "26",
					cy: "27",
					r: "4.5",
					fill: "none",
					stroke: "#9333ea",
					strokeWidth: "2.8"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 444,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M16 23 L26 10 M24 23 L14 10",
					stroke: "#475569",
					strokeWidth: "3",
					strokeLinecap: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 445,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 441,
			columnNumber: 9
		}, void 0);
		case "compress": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "4",
					y: "4",
					width: "32",
					height: "32",
					rx: "10",
					fill: "#f3e8ff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 452,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M20 7 V16 M15.5 12.5 L20 17 L24.5 12.5",
					stroke: "#7c3aed",
					strokeWidth: "3",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 453,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M20 33 V24 M15.5 27.5 L20 23 L24.5 27.5",
					stroke: "#ec4899",
					strokeWidth: "3",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 454,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "10",
					y: "19",
					width: "20",
					height: "2.4",
					rx: "1.2",
					fill: "#f59e0b"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 455,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 451,
			columnNumber: 9
		}, void 0);
		case "rotate": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "4",
					y: "4",
					width: "32",
					height: "32",
					rx: "10",
					fill: "#ecfeff"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 462,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M28 16 A9 9 0 1 0 29 22",
					fill: "none",
					stroke: "#0891b2",
					strokeWidth: "3.4",
					strokeLinecap: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 463,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M24 16 H29.5 V10.5",
					fill: "none",
					stroke: "#0891b2",
					strokeWidth: "3.2",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 464,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 461,
			columnNumber: 9
		}, void 0);
		case "panel-open":
		case "panel-close": return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "4",
					y: "6",
					width: "32",
					height: "28",
					rx: "7",
					fill: "#e0f2fe",
					stroke: "#3b82f6",
					strokeWidth: "2.4"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 472,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
					x: "6",
					y: "8",
					width: "10",
					height: "24",
					rx: "4.5",
					fill: "#2563eb"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 473,
					columnNumber: 11
				}, void 0),
				name === "panel-open" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M22 15 L28 20 L22 25",
					fill: "none",
					stroke: "#1d4ed8",
					strokeWidth: "3",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 475,
					columnNumber: 13
				}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
					d: "M27 15 L21 20 L27 25",
					fill: "none",
					stroke: "#1d4ed8",
					strokeWidth: "3",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				}, void 0, false, {
					fileName: _jsxFileName$13,
					lineNumber: 477,
					columnNumber: 13
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 471,
			columnNumber: 9
		}, void 0);
		default: return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
			viewBox: "0 0 40 40",
			className: "w-full h-full",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("rect", {
				x: "4",
				y: "4",
				width: "32",
				height: "32",
				rx: "10",
				fill: "#3b82f6"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 485,
				columnNumber: 11
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("circle", {
				cx: "20",
				cy: "20",
				r: "8",
				fill: "#fef08a"
			}, void 0, false, {
				fileName: _jsxFileName$13,
				lineNumber: 486,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$13,
			lineNumber: 484,
			columnNumber: 9
		}, void 0);
	}
};
var Cartoon3DIcon = ({ name, size = "sm", animate = true, className = "", alt }) => {
	const [imgFailed, setImgFailed] = (0, import_react.useState)(false);
	const imageMeta = IMAGE_ICON_MAP[name];
	const sizeClass = SIZE_CLASSES[size];
	if (imageMeta && !imgFailed) return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
		className: `cartoon-3d-badge inline-flex items-center justify-center shrink-0 overflow-hidden bg-white ring-1 shadow-[0_3px_10px_rgba(15,23,42,0.12)] ${imageMeta.ring} ${sizeClass} ${animate ? "cartoon-3d-float" : ""} ${className}`,
		children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
			src: imageMeta.src,
			alt: alt ?? imageMeta.alt,
			referrerPolicy: "no-referrer",
			draggable: false,
			onError: () => setImgFailed(true),
			className: "w-full h-full object-contain p-[1px] select-none"
		}, void 0, false, {
			fileName: _jsxFileName$13,
			lineNumber: 510,
			columnNumber: 9
		}, void 0)
	}, void 0, false, {
		fileName: _jsxFileName$13,
		lineNumber: 505,
		columnNumber: 7
	}, void 0);
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
		className: `cartoon-3d-badge inline-flex items-center justify-center shrink-0 select-none drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)] ${sizeClass} ${animate ? "cartoon-3d-float" : ""} ${className}`,
		children: renderCartoonSvg(name)
	}, void 0, false, {
		fileName: _jsxFileName$13,
		lineNumber: 523,
		columnNumber: 5
	}, void 0);
};
// src/components/DocFlowLogo.tsx
var _jsxFileName$12 = "/app/applet/src/components/DocFlowLogo.tsx";
var DocFlowLogo = ({ size = "md", layout = "stacked", showWordmark = true, tone = "auto" }) => {
	const isStacked = layout === "stacked";
	const iconBox = isStacked ? size === "sm" ? "w-10 h-10 rounded-xl p-1" : size === "xl" ? "w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 xl:w-36 xl:h-36 rounded-3xl p-1.5" : size === "lg" ? "w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-1" : "w-12 h-12 sm:w-14 sm:h-14 rounded-2xl p-1" : size === "sm" ? "w-10 h-10 rounded-xl p-1" : size === "xl" ? "w-24 h-24 sm:w-28 sm:h-28 rounded-3xl p-1.5" : size === "lg" ? "w-16 h-16 rounded-2xl p-1" : "w-12 h-12 rounded-xl p-1";
	const textSize = isStacked ? size === "sm" ? "text-[10px]" : size === "xl" ? "text-lg sm:text-xl lg:text-2xl xl:text-[26px]" : size === "lg" ? "text-sm sm:text-base" : "text-[10.5px] sm:text-[11.5px]" : size === "sm" ? "text-base" : size === "xl" ? "text-2xl sm:text-3xl" : size === "lg" ? "text-2xl" : "text-lg sm:text-xl";
	const boxTone = size === "xl" ? tone === "dark" ? "bg-white ring-2 ring-white/30 shadow-[0_12px_32px_rgba(0,0,0,0.45)]" : "bg-white ring-1 ring-slate-200/90 shadow-[0_10px_28px_rgba(37,99,235,0.16)] dark:bg-white dark:ring-white/30 dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]" : tone === "dark" ? "bg-white ring-1 ring-white/25 shadow-[0_4px_14px_rgba(0,0,0,0.35)]" : tone === "light" ? "bg-white ring-1 ring-slate-200/90 shadow-[0_4px_12px_rgba(15,23,42,0.1)]" : "bg-white ring-1 ring-slate-200/90 shadow-[0_4px_12px_rgba(15,23,42,0.1)] dark:bg-white dark:ring-white/25 dark:shadow-[0_4px_14px_rgba(0,0,0,0.38)]";
	const wordmarkTone = tone === "dark" ? "text-white" : tone === "light" ? "text-slate-900" : "text-slate-900 dark:text-white";
	const redTone = tone === "dark" ? "text-[#fb7185]" : tone === "light" ? "text-red-600" : "text-red-600 dark:text-[#fb7185]";
	const blueTone = tone === "dark" ? "text-[#38bdf8]" : tone === "light" ? "text-blue-600" : "text-blue-600 dark:text-[#38bdf8]";
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
		className: `inline-flex shrink-0 select-none ${isStacked ? size === "xl" ? "flex-col items-center justify-center gap-2" : "flex-col items-center justify-center gap-0.5" : "items-center gap-2.5"}`,
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
			className: `${iconBox} cartoon-3d-badge shrink-0 overflow-hidden flex items-center justify-center ${boxTone}`,
			children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
				src: logo_123pdfworld_default,
				alt: "123PDFWORLD",
				className: "w-full h-full object-contain scale-105",
				draggable: false
			}, void 0, false, {
				fileName: _jsxFileName$12,
				lineNumber: 96,
				columnNumber: 9
			}, void 0)
		}, void 0, false, {
			fileName: _jsxFileName$12,
			lineNumber: 93,
			columnNumber: 7
		}, void 0), showWordmark && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
			className: `font-display font-black tracking-[-0.025em] leading-none whitespace-nowrap ${textSize} ${wordmarkTone}`,
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
				className: redTone,
				children: "123PDF"
			}, void 0, false, {
				fileName: _jsxFileName$12,
				lineNumber: 108,
				columnNumber: 11
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
				className: blueTone,
				children: "WORLD"
			}, void 0, false, {
				fileName: _jsxFileName$12,
				lineNumber: 109,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$12,
			lineNumber: 105,
			columnNumber: 9
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName$12,
		lineNumber: 84,
		columnNumber: 5
	}, void 0);
};
// \0stub:src/components/SiteRatingWidget.tsx
function SiteRatingCompactBadge() {
	return null;
}
function SiteRatingWidget() {
	return null;
}
// src/lib/featurePages.ts
var SITE_ORIGIN = "https://123pdfworld.com";
var FEATURE_PAGES = [
	{
		slug: "pdf-form",
		path: "/tools/pdf-form",
		name: "Fillable PDF Form Creator",
		shortLabel: "PDF Forms & Timed Tests",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "forms",
		title: "Free Fillable PDF Form Creator & Timed Test Maker | 123PDFWORLD",
		description: "Create interactive fillable PDF forms with text boxes, dropdowns, OMR grids, Indic scripts, and countdown timers free in your browser with zero uploads.",
		h1: "Free Online Fillable PDF Form Creator, OMR Grid & Timed Exam Designer",
		intro: "Turn any PDF, Word (.docx), or Excel (.xlsx/.csv) file into a clean, interactive AcroForm fillable PDF directly inside your browser. Place text boxes, multiline word-limited answer boxes, dropdowns, checkboxes, date pickers, signature fields, and OMR bubble grids with full Telugu, Hindi, Tamil, and Unicode font support.",
		highlights: [
			"Direct visual placement of text fields, checkboxes, dropdown menus, date fields, and signature blocks.",
			"Built-in Timed Exam & Test Mode with Start/Continue button gate, countdown timer, copy-paste blocking, and selective non-core field locking.",
			"Full Indic language support (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and more) with embedded Unicode fonts so typed words render cleanly.",
			"Start from an existing PDF or upload Word (.docx) / Excel (.xlsx) to edit layout first and convert into a fillable PDF in one click."
		],
		howToSteps: [
			"Upload a PDF, Word, or Excel file from your device or choose an existing document from your 123PDFWORLD Library.",
			"Select field tools (Text, Multiline, Dropdown, OMR Grid, Checkbox, Signature) and click or drag directly on the page.",
			"Optionally configure word limits, paste blocking, Indic font embedding, or a timed test Start button.",
			"Click Generate Fillable PDF to download an ISO-standard interactive PDF instantly—100% locally with zero server uploads."
		],
		faqs: [{
			question: "Can I create Telugu, Hindi, or other Indian language fillable PDF forms?",
			answer: "Yes. 123PDFWORLD supports Unicode and Indic fonts inside fillable PDF forms so candidates and users can type regional scripts clearly without broken dots or boxes."
		}, {
			question: "Does the fillable PDF form creator upload my exam or office form to a server?",
			answer: "No. All form design, field embedding, and PDF generation run 100% locally in your browser memory—no files are sent to external servers."
		}],
		relatedSlugs: [
			"sign-pdf",
			"edit-pdf-text",
			"word-to-pdf",
			"excel-to-pdf"
		],
		priority: "0.9"
	},
	{
		slug: "page-numbers",
		path: "/tools/page-numbers",
		name: "Add Page Numbers to PDF",
		shortLabel: "Add Page Numbers",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "page-numbers",
		title: "Add Page Numbers to PDF Free Offline | 123PDFWORLD",
		description: "Insert customizable page numbers in PDF headers or footers with starting page rules, margins, and fonts free locally in your browser.",
		h1: "Add Sequential Page Numbers to Any PDF Document Offline",
		intro: "Stamp clean, aligned page numbers across reports, theses, court filings, and training manuals without uploading files. Preview exact header and footer positioning live before generating your numbered PDF.",
		highlights: [
			"Choose top or bottom left, center, or right placement with exact point margin control.",
			"Flexible formats including simple numbers (1), Page 1 of N, 1 / N, and custom starting page numbers.",
			"Skip cover pages or apply numbering only to selected page ranges like 2-25.",
			"Runs 100% privately inside your browser with instant live preview."
		],
		howToSteps: [
			"Select a PDF from your computer or open one from your local Library.",
			"Pick the header/footer position, numbering style, font size, color, and starting page.",
			"Check the live preview and click Run Add Page Numbers to save or download."
		],
		faqs: [{
			question: "Can I skip numbering on the cover page of my PDF?",
			answer: "Yes. Set the Start Page option to 2 (or specify a custom page range) so your title page stays clean while numbering starts on page 2."
		}, {
			question: "Are page numbers crisp vector text in the output PDF?",
			answer: "Yes. Page numbers are stamped directly into the PDF page streams at full print-sharp resolution without re-compressing existing pages."
		}],
		relatedSlugs: [
			"watermark",
			"crop-pdf",
			"merge-pdf",
			"batch-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "watermark",
		path: "/tools/watermark",
		name: "Add Watermark to PDF",
		shortLabel: "Add Watermark",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "watermark",
		title: "Add Text or Logo Watermark to PDF Free | 123PDFWORLD",
		description: "Stamp diagonal text or transparent PNG/JPG logo watermarks across PDF pages in any script, single or tiled, 100% locally in your browser.",
		h1: "Add Custom Text & Logo Watermarks to PDFs Offline",
		intro: "Protect drafts, invoices, certificates, and study material with customizable text or brand logo watermarks. Adjust opacity, angle, font size, color, and single or tiled grid coverage with real-time visual preview.",
		highlights: [
			"Supports both Unicode/Indic text watermarks (e.g. CONFIDENTIAL, DRAFT, or regional scripts) and transparent PNG/JPG logos.",
			"Single centered overlay or repeating tiled diagonal grid across every page.",
			"Fine-grained opacity, rotation angle, color, font size, and page range controls.",
			"Processes files 100% offline in your browser—confidential documents never leave your device."
		],
		howToSteps: [
			"Upload your PDF or pick one from your Library.",
			"Choose Text or Logo Image watermark mode and adjust angle, opacity, and tiling.",
			"Verify the live preview and click Run Add Watermark to download your protected PDF."
		],
		faqs: [{
			question: "Can I watermark PDFs with Telugu, Hindi, or non-Latin text?",
			answer: "Yes. 123PDFWORLD renders full Unicode and Indian script watermarks cleanly with zero missing characters."
		}, {
			question: "Can I watermark multiple PDFs at once?",
			answer: "Yes. Use the Batch PDF Processor tool to watermark a whole queue of PDFs sequentially and download them in one ZIP file."
		}],
		relatedSlugs: [
			"batch-pdf",
			"page-numbers",
			"redact-pdf",
			"sign-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "crop-pdf",
		path: "/tools/crop-pdf",
		name: "Crop PDF Margins",
		shortLabel: "Crop PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "crop",
		title: "Crop PDF Pages & Trim Margins Online Free | 123PDFWORLD",
		description: "Trim white margins, headers, or scanner borders from all or selected PDF pages accurately with live visual crop guides—100% offline.",
		h1: "Crop PDF Margins & Trim Page Borders Online Free",
		intro: "Remove excess white space, dark photocopy edges, or unwanted running headers from PDF pages cleanly. Set top, right, bottom, and left crop margins in points, millimeters, or inches with a live crop boundary overlay.",
		highlights: [
			"Visual crop overlay shows the exact trim box on your document before saving.",
			"Apply trims across every page or target specific page ranges such as odd/even ranges.",
			"Preserves vector text selectability and print clarity with zero raster degradation.",
			"100% client-side execution with no file uploads or watermarks."
		],
		howToSteps: [
			"Choose a local PDF or select one from your 123PDFWORLD Library.",
			"Adjust top, right, bottom, and left crop values while watching the live page preview.",
			"Click Run Crop PDF to download the trimmed document instantly."
		],
		faqs: [{
			question: "Does cropping a PDF reduce text quality?",
			answer: "No. Cropping updates the PDF CropBox and MediaBox coordinates directly, keeping all vector fonts and images sharp."
		}, {
			question: "Can I crop only specific pages instead of the whole file?",
			answer: "Yes. Enter a page range like 1-3 or 5,8-12 to trim only the pages that need margin adjustment."
		}],
		relatedSlugs: [
			"reorder-rotate-pdf",
			"split-pdf",
			"print-ready-pdf",
			"page-numbers"
		],
		priority: "0.8"
	},
	{
		slug: "unlock-pdf",
		path: "/tools/unlock-pdf",
		name: "Unlock PDF Password",
		shortLabel: "Unlock PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "unlock",
		title: "Unlock Password-Protected PDF Offline Free | 123PDFWORLD",
		description: "Remove owner editing/printing restrictions or open passwords from PDFs you own right inside your browser—zero server uploads.",
		h1: "Unlock PDF Restrictions & Remove Passwords Locally",
		intro: "Need to print, merge, or archive a bank statement or PDF that you already have the password for? Unlock owner restrictions and remove password prompts completely offline so your password and document never leave your device.",
		highlights: [
			"Removes copy, print, and editing restrictions as well as user open passwords when you supply the valid password.",
			"Password and file bytes stay 100% in your local browser memory—never transmitted to any server.",
			"Produces a clean standard PDF ready for merging, editing, or archiving.",
			"Supports batch unlocking via the Batch PDF Processor tool."
		],
		howToSteps: [
			"Select your password-protected or restricted PDF file.",
			"Enter the document password if an open password is required.",
			"Click Run Unlock PDF to generate and download an unrestricted copy locally."
		],
		faqs: [{
			question: "Is it safe to enter my bank statement password here?",
			answer: "Yes. 123PDFWORLD is a non-server browser service—both your PDF and password remain strictly inside your local device memory and are never uploaded."
		}, {
			question: "Can this unlock a PDF if I do not know the open password?",
			answer: "Owner editing/printing restrictions can be cleared automatically, while strong user open-encrypted PDFs require entering the authorized password first."
		}],
		relatedSlugs: [
			"repair-pdf",
			"batch-pdf",
			"merge-pdf",
			"redact-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "repair-pdf",
		path: "/tools/repair-pdf",
		name: "Repair Corrupted PDF",
		shortLabel: "Repair PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "repair",
		title: "Repair Corrupted or Damaged PDF Free Offline | 123PDFWORLD",
		description: "Fix broken PDF headers, damaged cross-reference tables, and malformed pages locally in your browser and rebuild a clean ISO PDF.",
		h1: "Repair Damaged & Corrupted PDF Files Offline",
		intro: "Recover PDFs that fail to open in viewers, show broken xref errors, or come out malformed from legacy scanners and government portals. 123PDFWORLD repairs structure locally and falls back to clean visual page reconstruction when streams are badly damaged.",
		highlights: [
			"Fixes broken headers, corrupt cross-reference (xref) tables, and missing EOF markers.",
			"Rebuilds clean ISO 32000-2 compliant output readable by all desktop and mobile viewers.",
			"Automatic fallback recovery mode rescues visible pages even from severely damaged files.",
			"Runs 100% locally in your browser with zero third-party uploads."
		],
		howToSteps: [
			"Upload the damaged PDF file from your computer.",
			"Enter a password if the file is encrypted, then click Run Repair PDF.",
			"Preview the recovered pages and download your rebuilt clean PDF."
		],
		faqs: [{
			question: "What kinds of PDF corruption can be repaired in the browser?",
			answer: "Broken xref tables, truncated trailers, invalid object streams, and malformed page trees can usually be rebuilt cleanly into a fresh standard PDF."
		}, {
			question: "Will my original damaged file be overwritten?",
			answer: "No. The repair tool always creates a brand-new repaired copy for download so your original file stays untouched."
		}],
		relatedSlugs: [
			"unlock-pdf",
			"pdf-to-pdfa",
			"compress-pdf",
			"print-ready-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "pdf-to-pdfa",
		path: "/tools/pdf-to-pdfa",
		name: "Convert PDF to PDF/A-2b",
		shortLabel: "PDF to PDF/A-2b",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "pdfa",
		title: "Convert PDF to ISO PDF/A-2b Archive Free | 123PDFWORLD",
		description: "Convert standard PDFs to ISO 19005-2 PDF/A-2b archival format with embedded sRGB ICC profile, XMP metadata, and language tags offline.",
		h1: "Convert PDF to ISO 19005-2 PDF/A-2b Archival Format",
		intro: "Prepare legal records, government submissions, academic theses, and long-term business archives in ISO PDF/A-2b format directly in your browser. Embeds calibrated sRGB ICC color output intent, synchronized UTF-8 XMP metadata, and document language tags.",
		highlights: [
			"Embeds ISO-compliant sRGB OutputIntent ICC color profile automatically.",
			"Writes synchronized UTF-8 XMP metadata with pdfaid:part=2 and conformance=B.",
			"Lets you set archival Title, Author, and BCP-47 Document Language tags cleanly.",
			"100% private client-side conversion with zero file uploads."
		],
		howToSteps: [
			"Upload your source PDF or select it from your Library.",
			"Fill in optional archival metadata (Title, Author, Language tag).",
			"Click Run PDF to PDF/A-2b to generate and download your archival PDF."
		],
		faqs: [{
			question: "Why do courts, universities, and archives require PDF/A-2b?",
			answer: "PDF/A-2b standardizes color profiles, metadata, and self-contained page structure so documents open and print identically decades later."
		}, {
			question: "Can I verify PDF/A compliance metadata in 123PDFWORLD?",
			answer: "Yes. Open any PDF in the Viewer & Editor and click Preflight to inspect its PDF/A tag, embedded fonts, and color profile."
		}],
		relatedSlugs: [
			"repair-pdf",
			"print-ready-pdf",
			"sign-pdf",
			"compress-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "pdf-to-markdown",
		path: "/tools/pdf-to-markdown",
		name: "Convert PDF to Markdown",
		shortLabel: "PDF to Markdown",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "markdown",
		title: "Convert PDF to Clean Markdown (.md) Free | 123PDFWORLD",
		description: "Extract headings, paragraphs, bullet lists, and tables from PDFs into clean UTF-8 Markdown (.md) for docs, Notion, Obsidian, and AI prompts.",
		h1: "Convert PDF Documents to Clean UTF-8 Markdown (.md)",
		intro: "Turn PDF reports, manuals, and research papers into structured Markdown text with headings, bullet lists, page separators, and tables—ready to paste into GitHub, Notion, Obsidian, or LLM workflows.",
		highlights: [
			"Detects heading hierarchy, bulleted lists, paragraphs, and tabular rows automatically.",
			"Optional page break dividers and page number markers for long multi-page PDFs.",
			"Full UTF-8 Unicode support across English, Indian languages, and global scripts.",
			"One-click Copy to Clipboard or Download .md file—100% offline in your browser."
		],
		howToSteps: [
			"Select or upload any PDF document.",
			"Toggle page breaks and page number headers as needed.",
			"Click Run PDF to Markdown, then copy the clean output or download the .md file."
		],
		faqs: [{
			question: "Does PDF to Markdown work with Notion, Obsidian, and GitHub?",
			answer: "Yes. Output uses clean standard GitHub-Flavored Markdown syntax with UTF-8 encoding that pastes directly into Notion, Obsidian, VS Code, and GitHub."
		}, {
			question: "What if my PDF is a scanned image without selectable text?",
			answer: "First run it through our Offline PDF OCR tool to extract searchable text, or copy the OCR text directly."
		}],
		relatedSlugs: [
			"pdf-ocr",
			"pdf-to-word",
			"html-to-pdf",
			"compare-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "word-to-pdf",
		path: "/tools/word-to-pdf",
		name: "Convert Word to PDF",
		shortLabel: "Word to PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "word-to-pdf",
		title: "Convert Word (.docx) to PDF Free Offline | 123PDFWORLD",
		description: "Convert Microsoft Word (.docx) documents into clean paginated PDF files directly in your browser with full multilingual & Indic script support.",
		h1: "Convert Word (.docx) to PDF Offline with Full Script Support",
		intro: "Convert .docx documents, letters, resumes, and multilingual reports into crisp, paginated PDF files locally in your browser—no Microsoft Office installation and no cloud upload required.",
		highlights: [
			"Preserves headings, paragraphs, lists, tables, and page pagination cleanly.",
			"Full Unicode shaping for English, Telugu, Hindi, Tamil, Arabic, and world languages.",
			"One-click handoff to add fillable form fields or digital signatures after conversion.",
			"Runs 100% privately inside your browser with zero file uploads."
		],
		howToSteps: [
			"Upload your .docx Word document from your computer.",
			"Click Run Word to PDF to render paginated PDF pages locally.",
			"Inspect the live preview, download your PDF, or click Add Fillable Form Fields."
		],
		faqs: [{
			question: "Do I need Microsoft Word installed to convert DOCX to PDF?",
			answer: "No. 123PDFWORLD parses and paginates .docx files completely inside your web browser on Windows, Mac, Linux, or mobile."
		}, {
			question: "Can I turn a Word document into a fillable PDF form?",
			answer: "Yes. You can either convert it here and click Add Fillable Form Fields, or upload the .docx directly inside the Fillable PDF Form Creator."
		}],
		relatedSlugs: [
			"pdf-to-word",
			"pdf-form",
			"excel-to-pdf",
			"ppt-to-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "excel-to-pdf",
		path: "/tools/excel-to-pdf",
		name: "Convert Excel to PDF",
		shortLabel: "Excel to PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "excel-to-pdf",
		title: "Convert Excel (.xlsx, .xls, .csv) to PDF Free | 123PDFWORLD",
		description: "Convert Excel spreadsheets and CSV tables into auto-fitted, readable PDF pages with portrait or landscape layout 100% locally in your browser.",
		h1: "Convert Excel (.xlsx, .xls) & CSV Spreadsheets to PDF Free",
		intro: "Turn financial tables, attendance sheets, and multi-tab Excel workbooks into crisp, auto-fitted PDF documents without columns breaking awkwardly across pages.",
		highlights: [
			"Supports .xlsx, .xls, and .csv spreadsheets with multi-sheet pagination.",
			"Smart Auto, Portrait, or Landscape orientation to keep wide tables readable.",
			"Full Unicode and Indic text rendering inside spreadsheet cells.",
			"100% offline processing keeps sensitive financial spreadsheets strictly on your device."
		],
		howToSteps: [
			"Upload your .xlsx, .xls, or .csv file from your device.",
			"Choose Auto, Portrait, or Landscape page orientation.",
			"Click Run Excel to PDF to preview and download your clean PDF."
		],
		faqs: [{
			question: "Will wide Excel tables get cut off on the right side?",
			answer: "Auto orientation detects wide tables and automatically switches to Landscape with smart column scaling so all columns fit cleanly."
		}, {
			question: "Are my financial spreadsheets uploaded to a server?",
			answer: "Never. Spreadsheet parsing and PDF rendering execute entirely in your local browser."
		}],
		relatedSlugs: [
			"pdf-to-excel",
			"word-to-pdf",
			"pdf-form",
			"ppt-to-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "ppt-to-pdf",
		path: "/tools/ppt-to-pdf",
		name: "Convert PowerPoint to PDF",
		shortLabel: "PowerPoint to PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "ppt-to-pdf",
		title: "Convert PowerPoint (.pptx) to PDF Free Offline | 123PDFWORLD",
		description: "Convert PowerPoint .pptx slide decks into crisp widescreen PDF handouts preserving slide geometry and multilingual scripts—zero uploads.",
		h1: "Convert PowerPoint (.pptx) Slide Decks to PDF Locally",
		intro: "Export classroom lectures, pitch decks, and training presentations from .pptx to universal PDF format right in your browser while preserving slide proportions and Unicode typography.",
		highlights: [
			"Preserves original slide dimensions (16:9 widescreen or 4:3) accurately.",
			"Renders English, Indian, and global language slide text cleanly.",
			"Instant live slide preview before downloading or saving to your Library.",
			"100% client-side execution with zero watermarks or upload limits."
		],
		howToSteps: [
			"Upload your .pptx PowerPoint deck.",
			"Click Run PowerPoint to PDF to generate crisp PDF slides locally.",
			"Preview each slide and download your finished PDF handout."
		],
		faqs: [{
			question: "Does PowerPoint to PDF work without Microsoft PowerPoint?",
			answer: "Yes. It reads .pptx slides directly in your browser on any operating system with zero software installation."
		}, {
			question: "Can I convert a PDF back into an editable PowerPoint deck?",
			answer: "Yes. Use our PDF to PowerPoint converter to turn PDF pages back into editable .pptx slides."
		}],
		relatedSlugs: [
			"pdf-to-ppt",
			"word-to-pdf",
			"excel-to-pdf",
			"flipbook-reader"
		],
		priority: "0.8"
	},
	{
		slug: "html-to-pdf",
		path: "/tools/html-to-pdf",
		name: "Convert HTML to PDF",
		shortLabel: "HTML to PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "html-to-pdf",
		title: "Convert HTML File or Code to PDF Free Offline | 123PDFWORLD",
		description: "Turn .html files or pasted HTML markup with tables, headings, and lists into clean A4 or Letter PDF documents locally in your browser.",
		h1: "Convert HTML Files & Markup to Structured PDF Offline",
		intro: "Convert invoices, documentation pages, or custom HTML templates into crisp A4 or US Letter PDFs directly in your browser—supporting headings, tables, lists, and multilingual text.",
		highlights: [
			"Paste HTML code directly or upload a local .html/.htm file.",
			"Choose A4 or US Letter page size in Portrait or Landscape mode.",
			"Clean typography and table formatting across all world scripts.",
			"Zero external rendering servers—your HTML content stays completely private."
		],
		howToSteps: [
			"Paste your HTML markup or upload an .html file.",
			"Choose A4 or Letter size and Portrait or Landscape orientation.",
			"Click Run HTML to PDF to preview and download your formatted PDF."
		],
		faqs: [{
			question: "Can I paste an HTML invoice template and export it as an A4 PDF?",
			answer: "Yes. Paste your HTML table/invoice markup directly in the editor, pick A4 Portrait, and export a clean PDF immediately."
		}, {
			question: "Does HTML to PDF send my markup to a headless cloud browser?",
			answer: "No. Everything renders locally in your own browser without touching any server."
		}],
		relatedSlugs: [
			"word-to-pdf",
			"pdf-to-markdown",
			"print-ready-pdf",
			"pdf-to-pdfa"
		],
		priority: "0.75"
	},
	{
		slug: "compare-pdf",
		path: "/tools/compare-pdf",
		name: "Compare Two PDFs",
		shortLabel: "Compare PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "compare",
		title: "Compare Two PDF Files Side-by-Side Free | 123PDFWORLD",
		description: "Spot every visual pixel change and added or removed text line between two PDF versions side-by-side locally in your browser—100% private.",
		h1: "Compare Two PDF Documents Side-by-Side (Visual & Text Diff)",
		intro: "Review contract revisions, legal drafts, and specification updates in seconds. 123PDFWORLD highlights exact pixel differences and line-by-line Unicode text additions and deletions completely offline.",
		highlights: [
			"Three inspection views: Visual Diff Overlay, Side-by-Side Page Comparison, and Line-by-Line Text Diff.",
			"Detects added lines, removed lines, and visual layout or graphic changes per page.",
			"Export a shareable PDF Comparison Summary Report with one click.",
			"Confidential legal contracts stay 100% on your machine—zero cloud uploads."
		],
		howToSteps: [
			"Select Original PDF (A) and Revised PDF (B) from your device or Library.",
			"Click Run Compare PDF to analyze both documents locally page by page.",
			"Switch between Overlay, Side-by-Side, and Text Diff tabs to inspect every change."
		],
		faqs: [{
			question: "Does Compare PDF catch both text edits and visual graphic changes?",
			answer: "Yes. It runs both a pixel-level visual comparison and a line-by-line Unicode text diff on every page."
		}, {
			question: "Is it safe to compare confidential legal agreements?",
			answer: "Yes. Both PDFs are compared purely in your local browser memory and are never uploaded to any server."
		}],
		relatedSlugs: [
			"redact-pdf",
			"edit-pdf-text",
			"sign-pdf",
			"pdf-to-markdown"
		],
		priority: "0.85"
	},
	{
		slug: "redact-pdf",
		path: "/tools/redact-pdf",
		name: "Permanently Redact PDF",
		shortLabel: "Permanent Redact",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "redact",
		title: "Permanently Redact Sensitive PDF Text Free | 123PDFWORLD",
		description: "Irreversibly scrub names, emails, phone numbers, SSNs, and account numbers from PDFs by burning redacted pages locally—zero uploads.",
		h1: "Permanently Redact & Scrub Sensitive Data from PDFs Offline",
		intro: "Do not just draw a black rectangle over private text where anyone can still copy-paste it underneath. 123PDFWORLD permanently burns redacted regions into flat pixels on affected pages so hidden text is completely destroyed.",
		highlights: [
			"Auto-detect and scrub Email addresses, Phone numbers, and SSN / Card number patterns.",
			"Enter custom keywords or phrases (names, account numbers, case IDs) to redact across all pages.",
			"True irreversible raster burn destroys underlying PDF text operators on redacted pages.",
			"Runs 100% locally in your browser so sensitive files never leave your computer."
		],
		howToSteps: [
			"Upload the PDF containing sensitive information.",
			"Type custom words/phrases or enable auto-redaction for Emails, Phones, and SSN/Card numbers.",
			"Check the live redaction preview and click Run Permanent Redact to download the scrubbed PDF."
		],
		faqs: [{
			question: "Can someone copy or extract text underneath the black redaction boxes?",
			answer: "No. Affected pages are flattened into raster images after burning the opaque boxes, permanently eliminating the underlying text data."
		}, {
			question: "Are unredacted pages kept untouched?",
			answer: "Yes. Only pages containing matched sensitive regions are raster-burned; unaffected pages remain original."
		}],
		relatedSlugs: [
			"unlock-pdf",
			"watermark",
			"compare-pdf",
			"sign-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "print-ready-pdf",
		path: "/tools/print-ready-pdf",
		name: "Print-Ready PDF Converter",
		shortLabel: "Print-Ready PDF",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "print-ready",
		title: "Print-Ready Grayscale & B&W PDF Converter Free | 123PDFWORLD",
		description: "Convert PDFs to calibrated Full Color, True Grayscale, or Ink-Saver High-Contrast B&W at 150 or 300 DPI with built-in CMYK/font preflight.",
		h1: "Convert PDFs to Print-Ready Full Color, Grayscale & Ink-Saver B&W",
		intro: "Eliminate missing-font surprises at print shops and slash toner costs on office laser printers. Convert any PDF into flattened 150 DPI or 300 DPI Print-Ready Full Color, True Grayscale, or High-Contrast Black-and-White right in your browser.",
		highlights: [
			"Three calibrated profiles: Full Color (sRGB Print), True Grayscale (256-shade laser), and High-Contrast B&W (removes gray scan backgrounds).",
			"Selectable 150 DPI (fast office print) or 300 DPI (sharp print-shop quality) output.",
			"Automatic Print Preflight Audit warns about CMYK/spot colors and unembedded fonts before export.",
			"Cancellable low-memory page rendering runs 100% offline with zero uploads."
		],
		howToSteps: [
			"Upload your PDF or select it from your Library and check the automatic Print Preflight summary.",
			"Pick Full Color, True Grayscale, or High-Contrast B&W and choose 150 DPI or 300 DPI.",
			"Click Run Print-Ready PDF to generate and download your print-safe document."
		],
		faqs: [{
			question: "How does High-Contrast B&W save printer ink?",
			answer: "It cleans light gray shadows and paper backgrounds from scanned documents into pure white while keeping text crisp black."
		}, {
			question: "Does flattening fonts prevent Telugu or custom fonts from breaking at print shops?",
			answer: "Yes. Flattening renders every glyph accurately at 150 or 300 DPI so any printer prints exactly what you see on screen."
		}],
		relatedSlugs: [
			"compress-pdf",
			"pdf-to-pdfa",
			"batch-pdf",
			"crop-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "batch-pdf",
		path: "/tools/batch-pdf",
		name: "Batch PDF Processor",
		shortLabel: "Batch PDF Processor",
		category: "PDF Tools & Forms",
		section: "tools",
		toolId: "batch-process",
		title: "Batch Process Multiple PDFs & Download ZIP Free | 123PDFWORLD",
		description: "Compress, watermark, number, rotate, unlock, or convert multiple PDFs to grayscale sequentially in your browser and download one ZIP archive.",
		h1: "Batch PDF Processor — Process Multiple PDFs into One ZIP Offline",
		intro: "Save hours of repetitive clicking. Queue multiple PDFs from your computer or Library and apply Compression, Watermarks, Page Numbers, Rotation, Unlocking, or Print-Ready Grayscale sequentially with automatic memory cleanup between files.",
		highlights: [
			"Processes PDFs one by one with automatic canvas cleanup so your browser tab stays fast and responsive.",
			"Supports 7 batch actions: Recommended/Extreme Compress, Watermark, Page Numbers, Rotate, Unlock, and Grayscale.",
			"Live per-file status badges, progress bar, and instant Cancel button.",
			"Packs all processed PDFs automatically into a single downloadable .zip archive—100% locally."
		],
		howToSteps: [
			"Click Add PDFs to select multiple local PDF files (or click Add from Library).",
			"Choose your batch operation (Compress, Watermark, Page Numbers, Rotate, Unlock, or Grayscale).",
			"Click Process PDFs & Download ZIP to run the queue locally and download your single ZIP file."
		],
		faqs: [{
			question: "How many PDFs can I process in a single browser batch?",
			answer: "Because 123PDFWORLD is a non-server free service running in browser memory, batches support up to 180 MB total in the browser (and up to 500 MB in Desktop Reader)."
		}, {
			question: "Can I stop a batch job midway if I picked the wrong setting?",
			answer: "Yes. Click the Cancel button at any time to stop the queue immediately without freezing your browser."
		}],
		relatedSlugs: [
			"compress-pdf",
			"watermark",
			"merge-pdf",
			"print-ready-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "merge-pdf",
		path: "/tools/merge-pdf",
		name: "Merge PDF Files",
		shortLabel: "Merge PDF",
		category: "Organize & Optimize",
		section: "organizer",
		title: "Merge Multiple PDF Files Free Offline | 123PDFWORLD",
		description: "Combine multiple PDF documents into one clean PDF file locally in your browser with page reordering, rotation, and compression in one window.",
		h1: "Merge Multiple PDF Files into One Document — 100% Offline",
		intro: "Combine invoices, certificates, scanned notes, and multi-chapter reports into one unified PDF right inside your browser. Unlike single-purpose sites that make you upload and re-upload across pages, 123PDFWORLD lets you merge, reorder, rotate, and compress in one workspace.",
		highlights: [
			"Combine multiple PDFs in seconds with zero server uploads and no daily task caps.",
			"Reorder individual pages, jump pages to a target page number, or rotate sideways scans in the same window.",
			"Preserve original bookmarks, vector clarity, and print fidelity.",
			"Download instantly or save directly to your offline browser Library."
		],
		howToSteps: [
			"Open or upload the PDFs you want to combine into your 123PDFWORLD workspace.",
			"Select the documents to merge in the Merge PDFs panel and set your combined filename.",
			"Click Merge Selected PDFs, then download or further compress your merged file in one click."
		],
		faqs: [{
			question: "Is there a daily limit on how many PDFs I can merge for free?",
			answer: "No. 123PDFWORLD is 100% free with no hourly or daily merge limits, and every merge happens locally on your device."
		}, {
			question: "Can I reorder or delete pages right after merging?",
			answer: "Yes. The merged PDF opens straight in the same Organizer window so you can drag pages, move to a specific page number, rotate, or compress immediately."
		}],
		relatedSlugs: [
			"split-pdf",
			"compress-pdf",
			"reorder-rotate-pdf",
			"batch-pdf"
		],
		priority: "0.9"
	},
	{
		slug: "split-pdf",
		path: "/tools/split-pdf",
		name: "Split & Extract PDF Pages",
		shortLabel: "Split PDF",
		category: "Organize & Optimize",
		section: "organizer",
		title: "Split PDF & Extract Specific Pages Free | 123PDFWORLD",
		description: "Extract selected pages or custom ranges from any PDF into a brand-new PDF document locally in your browser—no uploads, no watermarks.",
		h1: "Split PDF & Extract Custom Page Ranges Free Offline",
		intro: "Pull out just the pages you need from bulky reports, books, or scanned bundles. Select thumbnails visually or enter page ranges to create a clean new PDF in seconds without sending private documents to any cloud server.",
		highlights: [
			"Click visual page thumbnails or type exact page ranges (e.g. 1-4, 9, 12-15) to extract.",
			"Zoom into any page thumbnail before deciding whether to keep, extract, or delete it.",
			"Keep your original PDF untouched while exporting the extracted pages cleanly.",
			"100% offline processing with instant download."
		],
		howToSteps: [
			"Open your PDF in the Organizer workspace.",
			"Select the pages you want to extract using the thumbnail checkboxes or range selector.",
			"Click Split Selected into New PDF and download your extracted document immediately."
		],
		faqs: [{
			question: "Does splitting a PDF modify or delete my original file?",
			answer: "No. Splitting creates a separate new PDF containing only your chosen pages while leaving your original file intact."
		}, {
			question: "Can I split a large PDF into smaller files to stay under email limits?",
			answer: "Yes. Extract chapters or page chunks into separate PDFs, or combine splitting with local compression for minimal file sizes."
		}],
		relatedSlugs: [
			"merge-pdf",
			"reorder-rotate-pdf",
			"compress-pdf",
			"crop-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "compress-pdf",
		path: "/tools/compress-pdf",
		name: "Compress PDF Online",
		shortLabel: "Compress PDF",
		category: "Organize & Optimize",
		section: "organizer",
		title: "Compress PDF File Size Free Offline | 123PDFWORLD",
		description: "Shrink large PDF files locally in your browser with Extreme, Recommended, and Lossless presets plus live progress and Cancel—zero uploads.",
		h1: "Compress PDF File Size Locally Without Uploading Files",
		intro: "Reduce oversized PDFs for email attachments, job applications, and government portal upload caps right on your device. Pick from calibrated Extreme (96 DPI), Recommended (144 DPI), or High-Quality Lossless presets with live before/after size savings.",
		highlights: [
			"Three calibrated compression presets: Extreme (smallest), Recommended (balanced), and High Quality (lossless structure).",
			"Smart Low-Memory page processing with live progress counter and instant Cancel button.",
			"Shows exact original vs. compressed size and percentage saved before you download.",
			"100% private on-device processing—no server uploads or watermarks."
		],
		howToSteps: [
			"Open your PDF in the Organizer & Compressor workspace.",
			"Pick Extreme, Recommended, or High Quality compression preset.",
			"Click Compress PDF, check the reduced file size, and click Save & Download."
		],
		faqs: [{
			question: "How much smaller can my PDF get with local compression?",
			answer: "Scanned and image-heavy PDFs often shrink by 50%–85% using Recommended or Extreme presets while remaining crisp and readable."
		}, {
			question: "Can I compress multiple PDFs at once?",
			answer: "Yes. Open our Batch PDF Processor to compress a whole list of PDFs sequentially and download them in one ZIP."
		}],
		relatedSlugs: [
			"batch-pdf",
			"merge-pdf",
			"print-ready-pdf",
			"split-pdf"
		],
		priority: "0.9"
	},
	{
		slug: "reorder-rotate-pdf",
		path: "/tools/reorder-rotate-pdf",
		name: "Reorder, Move & Rotate PDF",
		shortLabel: "Reorder & Rotate PDF",
		category: "Organize & Optimize",
		section: "organizer",
		title: "Reorder, Move to Page No. & Rotate PDF Free | 123PDFWORLD",
		description: "Drag thumbnails, jump any page directly to a target page number, rotate sideways scans 90°/180°, and delete blank pages locally in one window.",
		h1: "Reorder Pages, Move to Target Page Number & Rotate PDFs",
		intro: "Fix messy scanned PDFs fast without endless drag-and-drop scrolling. Inspect any page in a full-screen zoom modal, type an exact target page number to move it instantly, rotate sideways pages, and delete blanks in one unified workspace.",
		highlights: [
			"Direct \"Move to Page No.\" jump input — move page 42 straight to page 3 in one click.",
			"Full-screen Zoom Preview modal to inspect fine print before rotating, moving, or deleting.",
			"Rotate individual pages or all pages 90°, 180°, or 270° and delete unwanted blank pages.",
			"Runs 100% locally in your browser with instant ISO-compliant PDF saving."
		],
		howToSteps: [
			"Open your PDF in the Organizer workspace to view all page thumbnails.",
			"Drag pages, rotate sideways scans, or open Zoom Preview to type a target page number.",
			"Click Save Changes and download your cleanly organized PDF."
		],
		faqs: [{
			question: "How does Move to Target Page Number work?",
			answer: "Open any page thumbnail in Zoom Preview (or use the move control), type the exact destination page number (0 for beginning), and the page jumps there immediately."
		}, {
			question: "Does rotating pages lose quality?",
			answer: "No. Page rotation updates the native PDF /Rotate metadata cleanly without re-encoding images or text."
		}],
		relatedSlugs: [
			"merge-pdf",
			"split-pdf",
			"crop-pdf",
			"compress-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "edit-pdf-text",
		path: "/tools/edit-pdf-text",
		name: "Edit PDF Text In-Place",
		shortLabel: "Edit PDF Text",
		category: "Edit, Read & Sign",
		section: "viewer",
		title: "Edit PDF Text Directly On Page Free | 123PDFWORLD",
		description: "Click and edit existing PDF text directly on the page with font/background matching, PC local fonts, and Indic script support—100% offline.",
		h1: "Edit PDF Text Directly On-Page with Font & Background Matching",
		intro: "Fix typos, update dates, or revise paragraphs directly on your PDF page without awkward floating white boxes. 123PDFWORLD samples the original paper background, matches font family and ink color, lets you pick your PC system fonts, and supports English plus 22 Indian and world scripts.",
		highlights: [
			"Click directly on existing PDF text to edit words in-place while matching background color and typography.",
			"Load your own PC System Fonts via the Local Font Access picker (Chrome/Edge) for seamless styling.",
			"Add highlights, sticky notes, whiteout boxes, shapes, freehand drawings, stamps, and images.",
			"Save directly over the original local file in Chrome/Edge or download a flattened PDF with zero uploads."
		],
		howToSteps: [
			"Open any PDF from your computer (or click Open Direct in Chrome/Edge to save in-place).",
			"Choose Edit Text to click existing lines directly, or use Text, Highlight, Whiteout, and Stamp tools.",
			"Save directly back to your file or download your updated PDF cleanly."
		],
		faqs: [{
			question: "Can I edit PDF text in Telugu, Hindi, Tamil, or other Indian languages?",
			answer: "Yes. 123PDFWORLD includes built-in Unicode and Indic script shaping so regional language edits bake cleanly into the saved PDF."
		}, {
			question: "Can I save my edits straight back to the original PDF file on my PC?",
			answer: "Yes. In Chrome or Edge, open your PDF with Open Direct and click Save Over File to update it in-place without creating duplicate downloads."
		}],
		relatedSlugs: [
			"sign-pdf",
			"pdf-form",
			"translate-pdf",
			"redact-pdf"
		],
		priority: "0.9"
	},
	{
		slug: "sign-pdf",
		path: "/tools/sign-pdf",
		name: "Sign PDF & USB DSC Token",
		shortLabel: "Sign PDF & DSC",
		category: "Edit, Read & Sign",
		section: "viewer",
		title: "Sign PDF Online with eSign, X.509 & USB DSC | 123PDFWORLD",
		description: "Draw or upload handwritten eSignatures or apply cryptographic PFX/P12 X.509 and USB DSC hardware token digital signatures locally in your browser.",
		h1: "Sign PDF Documents with eSign, X.509 Certificates & USB DSC Tokens",
		intro: "Sign agreements, invoices, and official forms in seconds without uploading private keys or confidential documents. Draw a handwritten signature, upload a transparent scan, or sign cryptographically using a local .pfx/.p12 certificate or USB DSC hardware token.",
		highlights: [
			"Handwritten draw pad, typed cursive signature styles, and transparent PNG signature image upload.",
			"Cryptographic X.509 (.pfx / .p12) digital certificate signing executed locally with zero key upload.",
			"Supports Windows and Linux USB DSC hardware tokens via the optional local Desktop Reader bridge.",
			"Includes tamper-evident visual signature seal with signer name, timestamp, and reason."
		],
		howToSteps: [
			"Open the PDF you need to sign inside the 123PDFWORLD Viewer & Editor.",
			"Click Sign / DSC to draw a signature, upload your signature image, or select your X.509 / USB DSC certificate.",
			"Place the signature block on the page and save or download the signed PDF locally."
		],
		faqs: [{
			question: "Are my PFX certificate or private signing keys ever uploaded to a server?",
			answer: "Never. Cryptographic PKCS#7 / CMS PDF signing runs strictly on your own device so your private key never leaves your computer."
		}, {
			question: "Can I sign existing PDF digital signature form fields?",
			answer: "Yes. Clicking any AcroForm signature box opens the signing dialog directly and embeds your signature cleanly inside the box."
		}],
		relatedSlugs: [
			"edit-pdf-text",
			"pdf-form",
			"unlock-pdf",
			"pdf-to-pdfa"
		],
		priority: "0.9"
	},
	{
		slug: "flipbook-reader",
		path: "/tools/flipbook-reader",
		name: "3D PDF Flipbook Reader",
		shortLabel: "PDF Flipbook Reader",
		category: "Edit, Read & Sign",
		section: "viewer",
		title: "Free Online 3D PDF Flipbook Reader | 123PDFWORLD",
		description: "Read any PDF like a realistic two-page magazine or book with smooth page-turning flipbook mode, dark themes, and Read Aloud—100% offline.",
		h1: "Read Any PDF as an Interactive 3D Flipbook Magazine Offline",
		intro: "Transform e-books, catalogs, brochures, and study PDFs into an enjoyable two-page book reading experience right in your browser. Turn pages smoothly with keyboard arrows or clicks, toggle sepia/dark reading themes, and listen hands-free with Read Aloud.",
		highlights: [
			"Realistic two-page spread flipbook mode with smooth page-turn transitions.",
			"Works instantly on any local PDF without uploading your book or catalog to a third-party hosting site.",
			"Combines Flipbook mode with bookmarks, zoom, dark/sepia reading modes, and Read Aloud voice playback.",
			"Available on Web, Desktop Reader (Windows/Linux), Android, and Chrome Extension."
		],
		howToSteps: [
			"Open any PDF book, brochure, or magazine in 123PDFWORLD.",
			"Toggle Flipbook Mode in the viewer top toolbar to switch into two-page book view.",
			"Use arrow keys, swipe gestures, or page corners to turn pages naturally."
		],
		faqs: [{
			question: "Do I have to upload my e-book or brochure online to view it as a flipbook?",
			answer: "No. Unlike hosted flipbook services, 123PDFWORLD renders your local PDF as a flipbook privately on your own device."
		}, {
			question: "Does Flipbook mode work with large multi-page PDF books?",
			answer: "Yes. Smart offscreen canvas memory recycling keeps multi-page books smooth without exhausting browser RAM."
		}],
		relatedSlugs: [
			"pdf-read-aloud",
			"translate-pdf",
			"edit-pdf-text",
			"ppt-to-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "pdf-read-aloud",
		path: "/tools/pdf-read-aloud",
		name: "PDF Read Aloud & Audiobook",
		shortLabel: "PDF Read Aloud",
		category: "Edit, Read & Sign",
		section: "viewer",
		title: "Free PDF Read Aloud & Audiobook Voice Reader | 123PDFWORLD",
		description: "Listen to any PDF hands-free with live word/line highlighting, Audiobook mode, adjustable speed, and English plus Indian language voices offline.",
		h1: "PDF Read Aloud, Audiobook & Voice Reader (English & Indian Languages)",
		intro: "Give your eyes a break and turn textbooks, reports, and novels into instant audiobooks. 123PDFWORLD highlights each line as it reads aloud, supports English, Telugu, Hindi, Tamil, and global voices, and works smoothly on Web, Desktop, and Android.",
		highlights: [
			"Three playback styles: Standard Read Aloud, expressive Audiobook pacing, and rhythmic Sing mode.",
			"Synchronized live line highlighting and automatic page scrolling as speech progresses.",
			"Supports system voices plus built-in offline speech fallback for English and Indian scripts.",
			"Adjustable reading speed, pause/resume, and jump-to-any-page narration."
		],
		howToSteps: [
			"Open any PDF document or e-book in the Viewer & Editor.",
			"Click the Read Aloud speaker button and pick Read, Audiobook, or Sing mode.",
			"Adjust speed or language voice and listen hands-free while lines highlight automatically."
		],
		faqs: [{
			question: "Does PDF Read Aloud work on scanned PDFs too?",
			answer: "Yes. If a PDF is a scanned image, run our built-in Offline OCR first so the voice reader can narrate every page cleanly."
		}, {
			question: "Can I use PDF Read Aloud offline without an internet connection?",
			answer: "Yes. It uses your device voices and bundled offline speech synthesis so you can listen even in airplane mode."
		}],
		relatedSlugs: [
			"flipbook-reader",
			"translate-pdf",
			"pdf-ocr",
			"edit-pdf-text"
		],
		priority: "0.85"
	},
	{
		slug: "translate-pdf",
		path: "/tools/translate-pdf",
		name: "Translate PDF In-Place",
		shortLabel: "Translate PDF",
		category: "Edit, Read & Sign",
		section: "viewer",
		title: "Translate PDF Pages In-Place Free (22+ Languages) | 123PDFWORLD",
		description: "Translate full PDF pages or selected paragraphs right on top of the original layout across Telugu, Hindi, Tamil, Spanish, French, and 22+ languages.",
		h1: "Translate PDF Pages & Selected Areas In-Place Without Breaking Layout",
		intro: "Read foreign-language manuals, government notices, and study PDFs effortlessly. Translate an entire page or drag over any paragraph to overlay the translated text right over the original document while keeping tables, images, and diagrams intact.",
		highlights: [
			"Overlay translations directly over the original PDF layout — toggle original vs. translated text anytime.",
			"Supports English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Arabic, Spanish, French, German, Japanese, and more.",
			"Convert any translated block into a permanent editable PDF text box and save the translated PDF.",
			"Works cleanly with both native digital PDFs and OCR-extracted scanned pages."
		],
		howToSteps: [
			"Open your PDF in the Viewer & Editor and select your target translation language.",
			"Click Translate Page or drag over any specific area on the page to translate just that section.",
			"Read the live overlay, toggle back to original anytime, or convert it to permanent saved PDF text."
		],
		faqs: [{
			question: "Can I save a translated PDF as a new PDF file?",
			answer: "Yes. Click Convert to Edit on translated blocks or flatten your overlays to export a clean translated PDF."
		}, {
			question: "Does it support Indian regional languages like Telugu and Hindi?",
			answer: "Yes. Translations render in native Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and other Unicode fonts clearly."
		}],
		relatedSlugs: [
			"pdf-ocr",
			"edit-pdf-text",
			"pdf-read-aloud",
			"flipbook-reader"
		],
		priority: "0.85"
	},
	{
		slug: "pdf-ocr",
		path: "/tools/pdf-ocr",
		name: "Offline Multilingual PDF OCR",
		shortLabel: "PDF OCR (22+ Languages)",
		category: "OCR & Format Conversion",
		section: "ai-studio",
		title: "Free Offline PDF OCR (English & 22 Indian Languages) | 123PDFWORLD",
		description: "Extract searchable Unicode text from scanned PDFs and photos offline in English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, and global scripts.",
		h1: "Offline Multilingual PDF OCR — English, 22 Indian & World Languages",
		intro: "Turn scanned books, photographed notes, and non-selectable government PDFs into accurate, searchable Unicode text directly in your browser. Built-in WebAssembly OCR runs offline across English and Indian languages with zero server uploads.",
		highlights: [
			"Supports English plus Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Urdu, Arabic, CJK, and European scripts.",
			"Automatic multi-page chunking handles long scanned PDFs smoothly without crashing.",
			"Export recognized text directly into editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), or plain text.",
			"100% private local browser OCR with zero per-page fees."
		],
		howToSteps: [
			"Upload a scanned PDF or open one from your Library in the OCR & Convert workspace.",
			"Select the document language (e.g., English, Telugu, Hindi, Tamil, or multi-script).",
			"Run OCR locally, then copy the Unicode text or export directly to Word, Excel, or PowerPoint."
		],
		faqs: [{
			question: "Does offline OCR really support Telugu, Hindi, and Tamil scripts?",
			answer: "Yes. 123PDFWORLD uses bundled and cached fast Tesseract language models for all major Indian and international scripts."
		}, {
			question: "Are my scanned documents sent to an external OCR server?",
			answer: "No. Offline OCR runs 100% locally inside your browser using WebAssembly."
		}],
		relatedSlugs: [
			"pdf-to-word",
			"pdf-to-excel",
			"camera-pdf-scanner",
			"translate-pdf"
		],
		priority: "0.9"
	},
	{
		slug: "pdf-to-word",
		path: "/tools/pdf-to-word",
		name: "Convert PDF to Word (.docx)",
		shortLabel: "PDF to Word",
		category: "OCR & Format Conversion",
		section: "ai-studio",
		title: "Convert PDF to Editable Word (.docx) Free | 123PDFWORLD",
		description: "Convert native and scanned PDFs into editable Microsoft Word (.docx) files preserving headings, tables, images, and Unicode fonts offline.",
		h1: "Convert PDF to Editable Microsoft Word (.docx) Locally",
		intro: "Transform locked PDF contracts, resumes, and scanned documents into cleanly formatted Microsoft Word (.docx) files right in your browser. Preserves page size, headings, multi-column sections, tables, colors, embedded images, and Indian/world scripts.",
		highlights: [
			"Reconstructs editable paragraphs, tables, borders, colors, and embedded images into real .docx elements.",
			"Handles both digital PDFs and scanned PDFs via built-in multilingual OCR.",
			"Preserves Unicode and Indian scripts cleanly inside Microsoft Word and LibreOffice.",
			"100% free with zero daily task caps and zero server uploads."
		],
		howToSteps: [
			"Upload your PDF file in the OCR & Convert workspace.",
			"Choose Word (.docx) export mode (enable OCR if your PDF is a scan).",
			"Click Convert to generate and download your editable .docx document locally."
		],
		faqs: [{
			question: "Can I convert a scanned PDF into an editable Word file?",
			answer: "Yes. Built-in offline OCR recognizes scanned text across English and Indian languages before building the editable .docx file."
		}, {
			question: "Will my PDF leave my computer during conversion?",
			answer: "No. All PDF parsing, OCR, and .docx generation happen locally inside your browser."
		}],
		relatedSlugs: [
			"word-to-pdf",
			"pdf-ocr",
			"pdf-to-excel",
			"pdf-to-markdown"
		],
		priority: "0.9"
	},
	{
		slug: "pdf-to-excel",
		path: "/tools/pdf-to-excel",
		name: "Convert PDF to Excel (.xlsx)",
		shortLabel: "PDF to Excel",
		category: "OCR & Format Conversion",
		section: "ai-studio",
		title: "Convert PDF Tables to Excel (.xlsx) Free | 123PDFWORLD",
		description: "Extract PDF financial statements, invoices, and data tables into clean editable Microsoft Excel (.xlsx) spreadsheets locally—zero uploads.",
		h1: "Convert PDF Tables & Statements to Editable Excel (.xlsx)",
		intro: "Stop retyping numbers from bank statements, price lists, and tabular reports. 123PDFWORLD detects rows, columns, headers, and numeric values directly from PDFs and exports ready-to-edit .xlsx spreadsheets privately on your device.",
		highlights: [
			"Detects table gridlines, column widths, merged headers, and numeric values automatically.",
			"Multi-page PDFs export cleanly across structured spreadsheet rows or tabs.",
			"Supports scanned tabular PDFs via built-in offline OCR.",
			"Financial statements never touch any third-party server."
		],
		howToSteps: [
			"Upload your tabular PDF in the OCR & Convert workspace.",
			"Select Excel (.xlsx) as the output format.",
			"Run the local converter and download your ready-to-edit .xlsx spreadsheet."
		],
		faqs: [{
			question: "Is it safe to convert bank statements from PDF to Excel here?",
			answer: "Yes. Because 123PDFWORLD is a non-server browser service, your bank statements never leave your device."
		}, {
			question: "Can I convert my edited Excel sheet back into a PDF?",
			answer: "Yes. Use our Excel to PDF tool to export any .xlsx or .csv file back into a crisp auto-fitted PDF."
		}],
		relatedSlugs: [
			"excel-to-pdf",
			"pdf-to-word",
			"pdf-ocr",
			"unlock-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "pdf-to-ppt",
		path: "/tools/pdf-to-ppt",
		name: "Convert PDF to PowerPoint",
		shortLabel: "PDF to PowerPoint",
		category: "OCR & Format Conversion",
		section: "ai-studio",
		title: "Convert PDF to PowerPoint (.pptx) Free Offline | 123PDFWORLD",
		description: "Convert PDF slides and brochures into editable Microsoft PowerPoint (.pptx) decks preserving exact aspect ratios and visuals locally.",
		h1: "Convert PDF Documents into Editable PowerPoint (.pptx) Slides",
		intro: "Turn PDF handouts, lecture decks, and visual reports back into clean PowerPoint (.pptx) presentations directly in your browser—preserving original slide aspect ratio, headings, bullets, and visual backgrounds.",
		highlights: [
			"Matches original widescreen 16:9 or standard 4:3 page proportions accurately.",
			"Extracts editable slide text and embedded graphics cleanly into native .pptx slides.",
			"Works with both native PDFs and scanned slide handouts via offline OCR.",
			"100% private client-side conversion with zero watermarks."
		],
		howToSteps: [
			"Upload your PDF deck in the OCR & Convert workspace.",
			"Choose PowerPoint (.pptx) export.",
			"Click Convert to download your editable .pptx presentation immediately."
		],
		faqs: [{
			question: "Can I edit the text inside the exported PowerPoint file?",
			answer: "Yes. Text elements are placed as editable PowerPoint text boxes rather than locked flat screenshots."
		}, {
			question: "Does PDF to PowerPoint work on Mac, Linux, and Windows?",
			answer: "Yes. It runs in any modern browser and generates standard .pptx files compatible with Microsoft PowerPoint, Google Slides, and LibreOffice Impress."
		}],
		relatedSlugs: [
			"ppt-to-pdf",
			"pdf-to-images",
			"pdf-to-word",
			"flipbook-reader"
		],
		priority: "0.8"
	},
	{
		slug: "pdf-to-images",
		path: "/tools/pdf-to-images",
		name: "Convert PDF to PNG, JPG & SVG",
		shortLabel: "PDF to Images",
		category: "OCR & Format Conversion",
		section: "ai-studio",
		title: "Convert PDF to High-Res PNG, JPG, WebP & SVG | 123PDFWORLD",
		description: "Export PDF pages as ultra-sharp PNG, JPG, WebP, or SVG images locally in your browser with selectable resolution and instant download.",
		h1: "Convert PDF Pages to High-Resolution PNG, JPG, WebP & SVG",
		intro: "Need crisp PDF pages for social media, WhatsApp sharing, slides, or graphic design? Render any or all pages of a PDF into high-DPI PNG, JPG, WebP, or scalable SVG images directly on your device with zero quality compression surprises.",
		highlights: [
			"Four output formats: lossless PNG, compact JPG, modern WebP, and crisp SVG.",
			"Adjustable export DPI for sharp text, diagrams, and charts.",
			"Download individual pages or export all pages in one batch cleanly.",
			"Runs 100% offline in your browser with zero uploads."
		],
		howToSteps: [
			"Upload your PDF in the OCR & Convert workspace.",
			"Pick PNG, JPG, WebP, or SVG format and choose your target quality/DPI.",
			"Click Export Images to save crisp page images straight to your device."
		],
		faqs: [{
			question: "Which image format should I pick for PDF pages with sharp text?",
			answer: "Choose PNG or SVG for razor-sharp text and diagrams, or JPG/WebP for smaller file sizes on photo-heavy pages."
		}, {
			question: "Can I also convert multiple photos back into a single PDF?",
			answer: "Yes. Use our Photo to PDF tool to combine JPG, PNG, and WebP photos into a clean multi-page A4 PDF."
		}],
		relatedSlugs: [
			"photo-to-pdf",
			"print-ready-pdf",
			"pdf-to-ppt",
			"compress-pdf"
		],
		priority: "0.8"
	},
	{
		slug: "camera-pdf-scanner",
		path: "/tools/camera-pdf-scanner",
		name: "Camera & Hardware PDF Scanner",
		shortLabel: "Camera PDF Scanner",
		category: "Scan to PDF",
		section: "scanner",
		title: "Free Webcam, Phone & Flatbed PDF Scanner | 123PDFWORLD",
		description: "Scan paper documents into crisp multi-page A4 PDFs with your webcam, smartphone camera, or desktop flatbed scanner using 4-corner flattening.",
		h1: "Live Webcam, Phone Camera & Hardware Flatbed PDF Scanner",
		intro: "Turn paper contracts, ID cards, receipts, and textbook chapters into straight, print-clean multi-page A4 PDFs straight from your browser. Features automatic 4-corner perspective dewarping, Flat Paper shadow removal, and optional local WIA/SANE/AirScan desktop flatbed scanner support.",
		highlights: [
			"Live laptop webcam and smartphone rear-camera capture with instant page framing.",
			"Precision 4-corner perspective flattening straightens angled desk photos into crisp A4 pages.",
			"Four clean scan filters: Original Color, Flat Paper shadow removal, Crisp Document, and B&W Ink.",
			"Connects directly to local desktop flatbed & ADF scanners via optional loopback bridge—zero cloud relay."
		],
		howToSteps: [
			"Open the Scanner workspace and click Start Camera (or connect your local flatbed scanner).",
			"Capture one or more pages, adjust the 4 document corners, and pick Flat Paper or B&W Ink filter.",
			"Reorder pages if needed and click Save Multi-Page PDF to download or edit immediately."
		],
		faqs: [{
			question: "Are photos captured by my camera uploaded to any server?",
			answer: "No. Camera video frames, perspective cropping, filters, and PDF assembly run 100% locally on your device."
		}, {
			question: "Can I run OCR on documents I scan with my phone or webcam?",
			answer: "Yes. Save your scanned PDF and open it straight in OCR & Convert to extract searchable text in English or 22 Indian languages."
		}],
		relatedSlugs: [
			"photo-to-pdf",
			"pdf-ocr",
			"compress-pdf",
			"sign-pdf"
		],
		priority: "0.85"
	},
	{
		slug: "photo-to-pdf",
		path: "/tools/photo-to-pdf",
		name: "Convert Photos to PDF",
		shortLabel: "Photo to PDF",
		category: "Scan to PDF",
		section: "scanner",
		title: "Convert Photos & Images (JPG, PNG) to A4 PDF Free | 123PDFWORLD",
		description: "Combine JPG, PNG, and WebP photos into a clean multi-page A4 PDF with automatic perspective straightening and Flat Paper filters offline.",
		h1: "Convert Photos & Gallery Images (JPG, PNG, WebP) to A4 PDF",
		intro: "Import photos of handwritten notes, certificates, bills, or ID documents from your phone or computer and assemble them into one neat, print-ready A4 PDF. Crop skewed corners, brighten dim shadows, and reorder pages locally.",
		highlights: [
			"Supports JPG, PNG, and WebP photos imported in batch from your device.",
			"Built-in 4-corner perspective crop and shadow-removing Flat Paper / B&W Ink filters.",
			"Drag to reorder pages, rotate sideways shots, and fit cleanly onto standard A4 PDF pages.",
			"100% offline execution—private ID and receipt photos never leave your device."
		],
		howToSteps: [
			"Click Import Photos in the Scanner workspace and select your JPG, PNG, or WebP images.",
			"Optionally crop document edges and apply Flat Paper or Crisp Document filters.",
			"Click Save Multi-Page PDF to download your combined A4 PDF immediately."
		],
		faqs: [{
			question: "Can I combine 20 phone photos into a single A4 PDF?",
			answer: "Yes. Import all your photos together, arrange them in the right order, and export one clean multi-page A4 PDF."
		}, {
			question: "Will my photos lose sharpness when converted to PDF?",
			answer: "No. Images are fitted cleanly to high-resolution A4 pages, and you can optionally compress the final PDF if you need a smaller email attachment."
		}],
		relatedSlugs: [
			"camera-pdf-scanner",
			"pdf-to-images",
			"compress-pdf",
			"merge-pdf"
		],
		priority: "0.85"
	}
];
var FEATURE_PAGES_BY_PATH = Object.fromEntries(FEATURE_PAGES.map((f) => [f.path.toLowerCase(), f]));
var FEATURE_PAGES_BY_SLUG = Object.fromEntries(FEATURE_PAGES.map((f) => [f.slug.toLowerCase(), f]));
var FEATURE_PAGE_BY_TOOL_ID = Object.fromEntries(FEATURE_PAGES.filter((f) => Boolean(f.toolId)).map((f) => [f.toolId, f]));
function findFeaturePageByPath(pathname) {
	const normalized = pathname.replace(/\/+$/, "").toLowerCase();
	if (!normalized) return null;
	if (FEATURE_PAGES_BY_PATH[normalized]) return FEATURE_PAGES_BY_PATH[normalized];
	if (normalized === "/tools/forms" || normalized === "/tools/pdf-forms") return FEATURE_PAGES_BY_SLUG["pdf-form"] || null;
	if (normalized === "/tools/crop") return FEATURE_PAGES_BY_SLUG["crop-pdf"] || null;
	if (normalized === "/tools/unlock") return FEATURE_PAGES_BY_SLUG["unlock-pdf"] || null;
	if (normalized === "/tools/repair") return FEATURE_PAGES_BY_SLUG["repair-pdf"] || null;
	if (normalized === "/tools/pdfa") return FEATURE_PAGES_BY_SLUG["pdf-to-pdfa"] || null;
	if (normalized === "/tools/markdown") return FEATURE_PAGES_BY_SLUG["pdf-to-markdown"] || null;
	if (normalized === "/tools/compare") return FEATURE_PAGES_BY_SLUG["compare-pdf"] || null;
	if (normalized === "/tools/redact") return FEATURE_PAGES_BY_SLUG["redact-pdf"] || null;
	if (normalized === "/tools/print-ready") return FEATURE_PAGES_BY_SLUG["print-ready-pdf"] || null;
	if (normalized === "/tools/batch-process") return FEATURE_PAGES_BY_SLUG["batch-pdf"] || null;
	return null;
}
// src/components/LibraryWorkspace.tsx
var _jsxFileName$11 = "/app/applet/src/components/LibraryWorkspace.tsx";
var DIRECTORY_CATEGORIES = [
	"PDF Tools & Forms",
	"Edit, Read & Sign",
	"Organize & Optimize",
	"OCR & Format Conversion",
	"Scan to PDF"
];
var MY_PDFS_STORAGE_KEY = "docflow_mypdfs_folder_name";
var FOLDER_VIEW_STORAGE_KEY = "docflow_folder_view_mode_v1";
var FOLDER_VIEW_OPTIONS = [
	{
		id: "list",
		label: "List",
		shortLabel: "List",
		title: "List view"
	},
	{
		id: "grid",
		label: "Grid",
		shortLabel: "Grid",
		title: "Grid view"
	},
	{
		id: "small",
		label: "Small",
		shortLabel: "S",
		title: "Small icons view"
	},
	{
		id: "medium",
		label: "Medium",
		shortLabel: "M",
		title: "Medium icons view"
	},
	{
		id: "large",
		label: "Large",
		shortLabel: "L",
		title: "Large icons view"
	}
];
var PDF_TOOL_GROUPS = [
	{
		section: "viewer",
		href: "/editor",
		title: "PDF Viewer, Editor & Voice Reader",
		subtitle: "Edit text in-place, e-sign, highlight, or listen & sing aloud in 40+ languages.",
		cartoonIcon: "viewer",
		hoverBorderClass: "hover:border-emerald-300 dark:hover:border-emerald-500/45",
		actionHoverClass: "hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/15 dark:hover:text-white",
		actions: [
			{
				label: "Edit Text",
				cartoonIcon: "edit"
			},
			{
				label: "Sign PDF",
				cartoonIcon: "tools"
			},
			{
				label: "Highlight",
				cartoonIcon: "reader"
			},
			{
				label: "Read & Sing Aloud",
				cartoonIcon: "audio"
			}
		]
	},
	{
		section: "scanner",
		href: "/scanner",
		title: "Live Camera & Hardware Scanner",
		subtitle: "Scan paper with webcam, phone, or USB/Wi-Fi scanner into editable, searchable PDFs.",
		cartoonIcon: "scanner",
		hoverBorderClass: "hover:border-cyan-300 dark:hover:border-cyan-500/45",
		actionHoverClass: "hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-800 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-500/15 dark:hover:text-white",
		actions: [
			{ label: "Live Camera" },
			{ label: "USB & Wi-Fi Scanner" },
			{ label: "Auto Crop" },
			{ label: "B&W / Paper Filter" },
			{ label: "Save Editable PDF" }
		]
	},
	{
		section: "organizer",
		href: "/organize",
		title: "Organise & Compress",
		subtitle: "Merge multiple files, split pages, re-order, rotate, or shrink file size locally.",
		cartoonIcon: "organizer",
		hoverBorderClass: "hover:border-purple-300 dark:hover:border-purple-500/45",
		actionHoverClass: "hover:border-purple-300 hover:bg-purple-50 hover:text-purple-800 dark:hover:border-purple-400/50 dark:hover:bg-purple-500/15 dark:hover:text-white",
		actions: [
			{
				label: "Merge",
				cartoonIcon: "merge"
			},
			{
				label: "Split",
				cartoonIcon: "split"
			},
			{
				label: "Re-order",
				cartoonIcon: "tools"
			},
			{
				label: "Rotate",
				cartoonIcon: "rotate"
			},
			{
				label: "Compress",
				cartoonIcon: "compress"
			}
		]
	},
	{
		section: "ai-studio",
		href: "/convert",
		title: "Smart OCR & Office Converter",
		subtitle: "Turn scanned tables & PDFs into editable Word, Excel, PowerPoint, or 600 DPI images.",
		cartoonIcon: "ocr",
		hoverBorderClass: "hover:border-amber-300 dark:hover:border-amber-500/45",
		actionHoverClass: "hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:hover:border-amber-400/50 dark:hover:bg-amber-500/15 dark:hover:text-white",
		actions: [
			{
				label: "Convert to Word",
				cartoonIcon: "word"
			},
			{
				label: "Excel Tables",
				cartoonIcon: "excel"
			},
			{
				label: "PowerPoint",
				cartoonIcon: "ppt"
			},
			{
				label: "High-Res Image (JPG, PNG, SVG)",
				cartoonIcon: "image",
				onAction: "pdf-to-image"
			}
		]
	}
];
var DOCFLOW_FAQS = [
	{
		question: "Is 123PDFWORLD free to use?",
		answer: "Yes. 123PDFWORLD is free to use in your browser with no account required for viewing, editing, signing, scanning, organizing, OCR, and converting PDF files."
	},
	{
		question: "Are my PDF files uploaded to a third-party server?",
		answer: "No. PDF viewing, editing, signing, camera scanning, compression, offline OCR, and Office conversions run locally inside your browser and cache on your device. If you choose to sign in with Google, files sync directly to your own Google Drive folder."
	},
	{
		question: "Can I use 123PDFWORLD offline on Windows, Linux, or Android?",
		answer: "Yes. 123PDFWORLD is available as an installable Progressive Web App (PWA) and standalone offline Reader apps for Windows, Linux, and Android so your PDF viewer, voice reader, highlighter, offline OCR, and signing tools work without internet."
	},
	{
		question: "How does the live camera PDF scanner work on laptops and phones?",
		answer: "Open the Scanner tab and click Open Live Camera to stream directly from your laptop webcam or mobile camera in vertical portrait mode. Capture one or more pages, adjust the 4 document corners, rotate 90°, apply Flat Paper or B&W Ink filters, and save a multi-page A4 PDF."
	},
	{
		question: "Which formats can 123PDFWORLD convert PDFs into?",
		answer: "123PDFWORLD's OCR & Convert tool extracts searchable text locally and exports PDFs to editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and high-resolution images (JPG, PNG, WebP, and SVG up to 600 DPI) directly in your browser."
	}
];
function formatBytes$1(bytes) {
	if (!bytes) return "0 B";
	const k = 1024;
	const sizes = [
		"B",
		"KB",
		"MB",
		"GB"
	];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return `${(bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0)} ${sizes[i]}`;
}
var LibraryWorkspace = ({ documents, folders, searchQuery, onSearchChange, searchInputRef, isOnline, isSignedIn, isOwner, driveConnected, driveFolderUrl, hasPendingMetadataSync, syncing, onConnectDrive, onSyncNow, onUploadFiles, onImportUrl, onCreateBlankPdf, onOpenDocument, onOpenInTool, onToggleStar, onMoveToFolder, onShareDocument, onDeleteDocument, onDownloadDocument, onCreateFolder, onDeleteFolder, onOpenScanner, onOpenPdfToImage, onNavigateSection, onNavigateFeature, onNavigateLegal, onOpenDonate, onTrySamplePdf, onOpenDemo, userDisplayName }) => {
	const [filterMode, setFilterMode] = (0, import_react.useState)("all");
	const [dragActive, setDragActive] = (0, import_react.useState)(false);
	const [sampleBusy, setSampleBusy] = (0, import_react.useState)(null);
	const [urlInput, setUrlInput] = (0, import_react.useState)("");
	const [urlTitle, setUrlTitle] = (0, import_react.useState)("");
	const [showUrlModal, setShowUrlModal] = (0, import_react.useState)(false);
	const [importingUrl, setImportingUrl] = (0, import_react.useState)(false);
	const [urlError, setUrlError] = (0, import_react.useState)("");
	const [newFolderName, setNewFolderName] = (0, import_react.useState)("");
	const [showNewFolder, setShowNewFolder] = (0, import_react.useState)(false);
	const [myPdfsName, setMyPdfsName] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "MyPDFs";
		try {
			return window.localStorage.getItem(MY_PDFS_STORAGE_KEY)?.trim() || "MyPDFs";
		} catch {
			return "MyPDFs";
		}
	});
	const [editingMyPdfsName, setEditingMyPdfsName] = (0, import_react.useState)(false);
	const [draftMyPdfsName, setDraftMyPdfsName] = (0, import_react.useState)(myPdfsName);
	const [myPdfsOpen, setMyPdfsOpen] = (0, import_react.useState)(false);
	const [viewMode, setViewMode] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "grid";
		try {
			const saved = window.localStorage.getItem(FOLDER_VIEW_STORAGE_KEY);
			if (saved === "list" || saved === "grid" || saved === "small" || saved === "medium" || saved === "large") return saved;
		} catch {}
		return "grid";
	});
	const handleSelectViewMode = (mode) => {
		setViewMode(mode);
		setOpenMenuDocId(null);
		try {
			window.localStorage.setItem(FOLDER_VIEW_STORAGE_KEY, mode);
		} catch {}
	};
	const [openMenuDocId, setOpenMenuDocId] = (0, import_react.useState)(null);
	const [moveModalDoc, setMoveModalDoc] = (0, import_react.useState)(null);
	const [moveNewFolderName, setMoveNewFolderName] = (0, import_react.useState)("");
	const [shareModalDoc, setShareModalDoc] = (0, import_react.useState)(null);
	const [copiedShareLink, setCopiedShareLink] = (0, import_react.useState)(false);
	const [faqsOpen, setFaqsOpen] = (0, import_react.useState)(false);
	const [openFaqIndex, setOpenFaqIndex] = (0, import_react.useState)(0);
	const fileInputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (searchQuery.trim()) setMyPdfsOpen(true);
	}, [searchQuery]);
	(0, import_react.useEffect)(() => {
		if (!openMenuDocId) return;
		const handlePointerDown = (e) => {
			if (!e.target?.closest("[data-file-menu-root]")) setOpenMenuDocId(null);
		};
		const handleKeyDown = (e) => {
			if (e.key === "Escape") setOpenMenuDocId(null);
		};
		document.addEventListener("mousedown", handlePointerDown);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [openMenuDocId]);
	const handleTriggerShare = async (docItem) => {
		setOpenMenuDocId(null);
		if (await onShareDocument(docItem) === "modal") {
			setCopiedShareLink(false);
			setShareModalDoc(docItem);
		}
	};
	const handleCopyShareLink = async (link) => {
		try {
			await navigator.clipboard.writeText(link);
			setCopiedShareLink(true);
			setTimeout(() => setCopiedShareLink(false), 2e3);
		} catch {}
	};
	const handleSaveMyPdfsName = (e) => {
		e?.preventDefault();
		const cleaned = draftMyPdfsName.trim() || "MyPDFs";
		setMyPdfsName(cleaned);
		setDraftMyPdfsName(cleaned);
		setEditingMyPdfsName(false);
		try {
			window.localStorage.setItem(MY_PDFS_STORAGE_KEY, cleaned);
		} catch {}
	};
	const filteredDocs = documents.filter((d) => {
		if (filterMode === "starred" && !d.starred) return false;
		if (filterMode === "offline" && !d.cachedOffline) return false;
		if (filterMode !== "all" && filterMode !== "starred" && filterMode !== "offline" && d.folderId !== filterMode) return false;
		if (searchQuery.trim()) {
			const q = searchQuery.toLowerCase();
			return d.title.toLowerCase().includes(q) || d.ocrText && d.ocrText.toLowerCase().includes(q) || d.summary && d.summary.toLowerCase().includes(q);
		}
		return true;
	});
	const handleDrop = (e) => {
		e.preventDefault();
		setDragActive(false);
		if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
			onUploadFiles(e.dataTransfer.files);
			setMyPdfsOpen(true);
		}
	};
	const handleUrlSubmit = async (e) => {
		e.preventDefault();
		if (!urlInput.trim()) return;
		setUrlError("");
		setImportingUrl(true);
		try {
			await onImportUrl(urlInput.trim(), urlTitle.trim() || void 0);
			setUrlInput("");
			setUrlTitle("");
			setShowUrlModal(false);
			setMyPdfsOpen(true);
		} catch (err) {
			setUrlError(err instanceof Error ? err.message : "Unable to import PDF from URL.");
		} finally {
			setImportingUrl(false);
		}
	};
	const handleCreateFolderSubmit = (e) => {
		e.preventDefault();
		const trimmed = newFolderName.trim();
		if (!trimmed) return;
		onCreateFolder(trimmed, "#2563EB");
		setNewFolderName("");
		setShowNewFolder(false);
		setMyPdfsOpen(true);
	};
	const starredCount = documents.filter((d) => d.starred).length;
	const offlineCount = documents.filter((d) => d.cachedOffline).length;
	const renderThreeDotsMenu = (docItem, direction = "up", compactButton = false) => {
		const menuOpen = openMenuDocId === docItem.id;
		return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
			className: "relative",
			"data-file-menu-root": true,
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
				type: "button",
				onClick: (e) => {
					e.stopPropagation();
					setOpenMenuDocId((prev) => prev === docItem.id ? null : docItem.id);
				},
				title: "More options",
				"aria-label": `More options for ${docItem.title}`,
				"aria-haspopup": "menu",
				"aria-expanded": menuOpen,
				className: `${compactButton ? "p-1" : "p-1.5"} rounded-lg transition-colors ${menuOpen ? "bg-slate-200 text-slate-900 dark:bg-white/15 dark:text-white" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10"}`,
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(EllipsisVertical, { className: compactButton ? "w-3.5 h-3.5" : "w-4 h-4" }, void 0, false, {
					fileName: _jsxFileName$11,
					lineNumber: 501,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$11,
				lineNumber: 485,
				columnNumber: 9
			}, void 0), menuOpen && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				role: "menu",
				"aria-label": `Actions for ${docItem.title}`,
				onClick: (e) => e.stopPropagation(),
				className: `absolute right-0 ${direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"} z-40 w-44 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-xl dark:shadow-2xl py-1.5 text-xs`,
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => {
							setOpenMenuDocId(null);
							setMoveNewFolderName("");
							setMoveModalDoc(docItem);
						},
						className: "w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-blue-300 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderInput, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 523,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Move to..." }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 524,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 513,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => void handleTriggerShare(docItem),
						className: "w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700 dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-emerald-300 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Share2, { className: "w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 532,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Share" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 533,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 526,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { className: "my-1 border-t border-slate-100 dark:border-white/[0.08]" }, void 0, false, {
						fileName: _jsxFileName$11,
						lineNumber: 535,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => {
							setOpenMenuDocId(null);
							onDeleteDocument(docItem);
						},
						className: "w-full px-3 py-2 flex items-center gap-2.5 text-left font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Trash2, { className: "w-3.5 h-3.5 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 545,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Delete" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 546,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 536,
						columnNumber: 13
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$11,
				lineNumber: 505,
				columnNumber: 11
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$11,
			lineNumber: 484,
			columnNumber: 7
		}, void 0);
	};
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "flex-1 flex flex-col min-h-0 overflow-y-auto",
		onDragOver: (e) => {
			e.preventDefault();
			setDragActive(true);
		},
		onDragLeave: (e) => {
			if (e.currentTarget === e.target) setDragActive(false);
		},
		onDrop: handleDrop,
		children: [
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "flex-1 flex flex-col px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 lg:pt-5 pb-8 lg:pb-9 gap-6 max-w-[1440px] w-full mx-auto",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
						ref: fileInputRef,
						type: "file",
						multiple: true,
						"aria-label": "Upload PDF or image files",
						onChange: (e) => {
							if (e.target.files?.length) {
								onUploadFiles(e.target.files);
								e.target.value = "";
							}
						},
						className: "hidden"
					}, void 0, false, {
						fileName: _jsxFileName$11,
						lineNumber: 567,
						columnNumber: 9
					}, void 0),
					dragActive && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "rounded-2xl border-2 border-dashed border-blue-500 bg-blue-50/90 dark:bg-blue-500/15 p-8 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Upload, { className: "w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 584,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
							className: "font-display text-base font-bold text-slate-900 dark:text-white",
							children: ["Drop PDFs or photos here to add to ", myPdfsName]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 585,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 583,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
						"aria-label": "123PDFWORLD Overview",
						className: "w-full flex flex-col md:flex-row items-center md:items-start gap-5 md:gap-6 lg:gap-8",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "shrink-0 self-start flex flex-col items-center gap-2 p-2 sm:p-2.5 rounded-3xl bg-white/85 dark:bg-[#111c34]/80 border border-slate-200/80 dark:border-white/[0.08] shadow-sm",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DocFlowLogo, {
								size: "xl",
								layout: "stacked",
								tone: "auto"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 598,
								columnNumber: 13
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(SiteRatingCompactBadge, {}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 599,
								columnNumber: 13
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 597,
							columnNumber: 11
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex-1 min-w-0 flex flex-col items-center md:items-start text-center md:text-left gap-4 pt-0.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "font-mono text-[11px] sm:text-xs font-semibold tracking-[0.06em] uppercase text-blue-600 dark:text-[#60a5fa]",
									children: "100% Free & Private In-Browser · No Sign-Up Required"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 603,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h1", {
										className: "font-display text-3xl sm:text-4xl lg:text-[2.9rem] xl:text-[3.2rem] font-extrabold tracking-[-0.04em] leading-[1.06] text-balance bg-gradient-to-b from-slate-950 via-slate-800 to-slate-600 dark:from-white dark:to-slate-300 bg-clip-text text-transparent",
										children: "Edit, Listen, Scan & Convert Any PDF"
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 608,
										columnNumber: 15
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
										className: "text-sm sm:text-base text-slate-600 dark:text-[#94a3b8] max-w-2xl leading-relaxed",
										children: "Turn PDFs into audiobooks or songs, convert scanned tables to Word & Excel, edit text & e-sign — directly on your device with zero uploads."
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 611,
										columnNumber: 15
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 607,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex flex-wrap items-center justify-center md:justify-start gap-2.5 sm:gap-3 pt-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: () => fileInputRef.current?.click(),
											className: "btn-3d-prominent inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl text-sm font-bold bg-gradient-to-br from-[#2563eb] to-[#1e40af] text-white border border-blue-400/40 dark:border-white/25 hover:from-[#3b82f6] hover:to-[#1d4ed8] shadow-[0_8px_22px_rgba(37,99,235,0.36)] transition-all whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
												name: "upload",
												size: "sm",
												animate: true
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 623,
												columnNumber: 15
											}, void 0), "Drop or Pick PDF / Image"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 618,
											columnNumber: 13
										}, void 0),
										supportsBrowserFileSystemAccess() && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: async () => {
												const picked = await openPdfWithBrowserHandle();
												if (picked && picked.files.length > 0) onUploadFiles(picked.files, void 0, picked.handles);
											},
											title: "Open a PDF from your computer so Save writes directly back to the original file without extra download copies",
											className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 shadow-xs hover:border-emerald-400 hover:bg-emerald-100/70 dark:text-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:hover:bg-emerald-500/20 transition-all whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(HardDrive, { className: "w-4 h-4 text-emerald-600 dark:text-emerald-400" }, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 638,
												columnNumber: 17
											}, void 0), "Open Direct (Save In-Place)"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 627,
											columnNumber: 15
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: onOpenScanner,
											className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-cyan-400 hover:bg-cyan-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-cyan-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
												name: "scanner",
												size: "sm",
												animate: false
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 647,
												columnNumber: 15
											}, void 0), "Scan Photo"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 642,
											columnNumber: 13
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: onCreateBlankPdf,
											className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-blue-400 hover:bg-blue-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-blue-400/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
												name: "blank",
												size: "sm",
												animate: false
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 655,
												columnNumber: 15
											}, void 0), "Blank PDF"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 650,
											columnNumber: 13
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: () => setShowUrlModal(true),
											className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-blue-400 hover:bg-blue-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
												name: "url",
												size: "sm",
												animate: false
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 663,
												columnNumber: 15
											}, void 0), "Import URL"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 658,
											columnNumber: 13
										}, void 0),
										driveFolderUrl ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: driveFolderUrl,
											target: "_blank",
											rel: "noopener noreferrer",
											title: "Open your folder in Google Drive",
											className: "btn-3d inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-emerald-400 hover:bg-emerald-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-emerald-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
													name: "drive",
													size: "sm",
													animate: false
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 674,
													columnNumber: 17
												}, void 0),
												"Open Drive",
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3.5 h-3.5 text-slate-400" }, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 676,
													columnNumber: 17
												}, void 0)
											]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 667,
											columnNumber: 15
										}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: onConnectDrive,
											disabled: !isOnline,
											title: "Connect Google Drive to sync across devices",
											className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-emerald-400 hover:bg-emerald-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-emerald-500/40 dark:hover:bg-[#182849] disabled:opacity-50 transition-all whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
												name: "drive",
												size: "sm",
												animate: false
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 686,
												columnNumber: 17
											}, void 0), "Connect Drive"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 679,
											columnNumber: 15
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 617,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
									className: "text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
											className: "font-semibold text-slate-700 dark:text-slate-200",
											children: "Non-server free PDF service:"
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 693,
											columnNumber: 13
										}, void 0),
										" ",
										"Your files stay 100% private on your device (never uploaded to a server). Because processing runs inside browser memory, uploads are limited to",
										" ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", {
											className: "font-semibold text-slate-700 dark:text-slate-200",
											children: [getUploadSizePolicy().maxMb, " MB per file"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 697,
											columnNumber: 13
										}, void 0),
										" ",
										"with limited support for very large high-memory files."
									]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 692,
									columnNumber: 11
								}, void 0),
								onTrySamplePdf && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "w-full max-w-3xl rounded-2xl bg-white/95 dark:bg-[#111c34]/90 border border-blue-200/80 dark:border-blue-500/25 shadow-xs px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "text-center sm:text-left shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
											className: "font-display text-xs font-extrabold uppercase tracking-[0.06em] text-blue-700 dark:text-sky-400",
											children: "No PDF handy? Try live in 1 click"
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 707,
											columnNumber: 17
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
											className: "text-xs text-slate-600 dark:text-slate-400",
											children: "Loads an instant interactive sample — zero upload needed."
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 710,
											columnNumber: 17
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 706,
										columnNumber: 15
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "flex flex-wrap items-center justify-center sm:justify-end gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												disabled: sampleBusy !== null,
												onClick: async () => {
													setSampleBusy("read-aloud");
													try {
														await onTrySamplePdf("read-aloud");
													} finally {
														setSampleBusy(null);
													}
												},
												className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100/80 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30 dark:hover:bg-emerald-500/25 transition-colors disabled:opacity-60 whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
													name: "audio",
													size: "xs",
													animate: false
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 728,
													columnNumber: 19
												}, void 0), sampleBusy === "read-aloud" ? "Opening..." : "Listen / Sing Aloud"]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 715,
												columnNumber: 17
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												disabled: sampleBusy !== null,
												onClick: async () => {
													setSampleBusy("convert");
													try {
														await onTrySamplePdf("convert");
													} finally {
														setSampleBusy(null);
													}
												},
												className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:border-amber-400 hover:bg-amber-100/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30 dark:hover:bg-amber-500/25 transition-colors disabled:opacity-60 whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
													name: "excel",
													size: "xs",
													animate: false
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 744,
													columnNumber: 19
												}, void 0), sampleBusy === "convert" ? "Loading..." : "Table → Word / Excel"]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 731,
												columnNumber: 17
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												disabled: sampleBusy !== null,
												onClick: async () => {
													setSampleBusy("edit");
													try {
														await onTrySamplePdf("edit");
													} finally {
														setSampleBusy(null);
													}
												},
												className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:border-blue-400 hover:bg-blue-100/80 dark:bg-blue-500/15 dark:text-blue-200 dark:border-blue-400/30 dark:hover:bg-blue-500/25 transition-colors disabled:opacity-60 whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
													name: "edit",
													size: "xs",
													animate: false
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 760,
													columnNumber: 19
												}, void 0), sampleBusy === "edit" ? "Opening..." : "Edit & E-Sign"]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 747,
												columnNumber: 17
											}, void 0),
											onOpenDemo && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: onOpenDemo,
												className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-100/80 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-400/30 dark:hover:bg-indigo-500/25 transition-colors whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
													name: "demo",
													size: "xs",
													animate: false
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 769,
													columnNumber: 21
												}, void 0), "Live Walkthrough"]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 764,
												columnNumber: 19
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 714,
										columnNumber: 15
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 705,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "max-w-[640px] mx-auto md:mx-0 w-full space-y-2 pt-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "relative flex items-center",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Search, { className: "w-4 h-4 text-slate-400 dark:text-[#64748b] absolute left-4 pointer-events-none" }, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 780,
												columnNumber: 15
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
												ref: searchInputRef,
												type: "text",
												value: searchQuery,
												onChange: (e) => onSearchChange(e.target.value),
												placeholder: `Search ${myPdfsName}, OCR text, or summaries (Ctrl+F)...`,
												"aria-label": "Search PDF library",
												className: "w-full pl-11 pr-10 py-3 rounded-[14px] bg-white dark:bg-[#111c34]/75 border border-slate-200 dark:border-white/[0.08] shadow-xs text-sm text-slate-900 dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#64748b] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 781,
												columnNumber: 15
											}, void 0),
											searchQuery && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												"data-no-3d": true,
												onClick: () => onSearchChange(""),
												"aria-label": "Clear search",
												className: "absolute right-3 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white",
												children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 798,
													columnNumber: 19
												}, void 0)
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 791,
												columnNumber: 17
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 779,
										columnNumber: 13
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs text-slate-500 dark:text-[#94a3b8]",
										children: [
											isOnline ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cloud, { className: `w-3.5 h-3.5 shrink-0 ${driveConnected ? "text-emerald-600 dark:text-[#34d399]" : "text-blue-600 dark:text-[#60a5fa]"}` }, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 805,
												columnNumber: 17
											}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CloudOff, { className: "w-3.5 h-3.5 text-amber-500 dark:text-[#fbbf24] shrink-0" }, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 811,
												columnNumber: 17
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: !isOnline ? "Offline mode · Local device cache active" : driveConnected ? "Synced with Google Drive" : isSignedIn ? "Reconnect Google Drive to sync across devices" : "Local browser processing · Background tabs supported" }, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 813,
												columnNumber: 15
											}, void 0),
											driveConnected && isOnline && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
												"aria-hidden": "true",
												children: "·"
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 824,
												columnNumber: 19
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: onSyncNow,
												disabled: syncing,
												className: "inline-flex items-center gap-1 text-blue-600 dark:text-[#60a5fa] hover:text-blue-700 dark:hover:text-blue-300 hover:underline font-semibold",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(RefreshCw, { className: `w-3 h-3 ${syncing ? "animate-spin" : ""}` }, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 831,
													columnNumber: 21
												}, void 0), hasPendingMetadataSync ? "Save to Drive" : "Sync now"]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 825,
												columnNumber: 19
											}, void 0)] }, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 823,
												columnNumber: 17
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 803,
										columnNumber: 13
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 778,
									columnNumber: 11
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 602,
							columnNumber: 11
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 592,
						columnNumber: 9
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
						"aria-labelledby": "docflow-tools-heading",
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
							id: "docflow-tools-heading",
							className: "sr-only",
							children: "PDF Tools"
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 843,
							columnNumber: 11
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-5",
							children: PDF_TOOL_GROUPS.map((group) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: `card-3d rounded-[22px] bg-white dark:bg-[#111c34] border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none ${group.hoverBorderClass} p-5 sm:p-6 flex flex-col gap-4`,
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: group.href,
										onClick: (e) => {
											e.preventDefault();
											onNavigateSection(group.section);
										},
										className: "flex items-center gap-4 group min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
											name: group.cartoonIcon,
											size: "xl",
											animate: true
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 861,
											columnNumber: 21
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
												className: "font-display text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] transition-colors leading-snug",
												children: group.title
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 863,
												columnNumber: 23
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed",
												children: group.subtitle
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 866,
												columnNumber: 23
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 862,
											columnNumber: 21
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 853,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => onNavigateSection(group.section),
										"aria-label": `Open ${group.title}`,
										className: "p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:text-[#64748b] dark:hover:text-white dark:hover:bg-white/[0.06] transition-colors shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ArrowUpRight, { className: "w-4 h-4" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 877,
											columnNumber: 21
										}, void 0)
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 871,
										columnNumber: 19
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 852,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: group.actions.map((action) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => action.onAction === "pdf-to-image" ? onOpenPdfToImage() : onNavigateSection(group.section),
										className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200/90 dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] ${group.actionHoverClass} transition-colors whitespace-nowrap`,
										children: [action.cartoonIcon && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
											name: action.cartoonIcon,
											size: "xs",
											animate: false
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 894,
											columnNumber: 25
										}, void 0), action.label]
									}, action.label, true, {
										fileName: _jsxFileName$11,
										lineNumber: 883,
										columnNumber: 21
									}, void 0))
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 881,
									columnNumber: 17
								}, void 0)]
							}, group.section, true, {
								fileName: _jsxFileName$11,
								lineNumber: 848,
								columnNumber: 15
							}, void 0))
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 846,
							columnNumber: 11
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 842,
						columnNumber: 9
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("section", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-5 items-start",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							"aria-labelledby": "mypdfs-folder-heading",
							className: `rounded-2xl bg-white dark:bg-[#111c34]/70 border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none overflow-visible transition-all ${myPdfsOpen ? "lg:col-span-2" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "px-5 py-4 flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center gap-3.5 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => setMyPdfsOpen((v) => !v),
										"aria-expanded": myPdfsOpen,
										"aria-label": myPdfsOpen ? `Collapse ${myPdfsName} folder` : `Open ${myPdfsName} folder`,
										className: "w-10 h-10 rounded-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-600/15 dark:text-[#60a5fa] dark:hover:bg-blue-600/25 flex items-center justify-center transition-colors shrink-0",
										children: myPdfsOpen ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-5 h-5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 923,
											columnNumber: 33
										}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Folder, { className: "w-5 h-5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 923,
											columnNumber: 70
										}, void 0)
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 916,
										columnNumber: 17
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "min-w-0",
										children: [editingMyPdfsName ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("form", {
											onSubmit: handleSaveMyPdfsName,
											className: "flex items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
													type: "text",
													value: draftMyPdfsName,
													onChange: (e) => setDraftMyPdfsName(e.target.value),
													onKeyDown: (e) => {
														if (e.key === "Escape") {
															setDraftMyPdfsName(myPdfsName);
															setEditingMyPdfsName(false);
														}
													},
													maxLength: 40,
													autoFocus: true,
													"aria-label": "Custom library folder name",
													className: "px-2.5 py-1 rounded-lg text-sm font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-blue-500/60 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-44 sm:w-56"
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 929,
													columnNumber: 23
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "submit",
													title: "Save folder name",
													className: "p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500",
													children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Check, { className: "w-3.5 h-3.5" }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 949,
														columnNumber: 25
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 944,
													columnNumber: 23
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													onClick: () => {
														setDraftMyPdfsName(myPdfsName);
														setEditingMyPdfsName(false);
													},
													title: "Cancel rename",
													className: "p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10",
													children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-3.5 h-3.5" }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 960,
														columnNumber: 25
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 951,
													columnNumber: 23
												}, void 0)
											]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 928,
											columnNumber: 21
										}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												id: "mypdfs-folder-heading",
												onClick: () => setMyPdfsOpen((v) => !v),
												className: "font-display text-base font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-[#60a5fa] transition-colors truncate",
												children: [myPdfsName, " Workspace"]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 965,
												columnNumber: 23
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => {
													setDraftMyPdfsName(myPdfsName);
													setEditingMyPdfsName(true);
												},
												title: "Rename folder",
												"aria-label": "Rename library folder",
												className: "p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:text-[#64748b] dark:hover:text-[#60a5fa] dark:hover:bg-white/[0.06] transition-colors",
												children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Pencil, { className: "w-3.5 h-3.5" }, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 983,
													columnNumber: 25
												}, void 0)
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 973,
												columnNumber: 23
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 964,
											columnNumber: 21
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#64748b] font-mono tabular-nums mt-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
													documents.length,
													" ",
													documents.length === 1 ? "file" : "files"
												] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 989,
													columnNumber: 21
												}, void 0),
												starredCount > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
													"aria-hidden": "true",
													children: "·"
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 994,
													columnNumber: 25
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [starredCount, " starred"] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 995,
													columnNumber: 25
												}, void 0)] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 993,
													columnNumber: 23
												}, void 0),
												offlineCount > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
													"aria-hidden": "true",
													children: "·"
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1e3,
													columnNumber: 25
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [offlineCount, " offline"] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1001,
													columnNumber: 25
												}, void 0)] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 999,
													columnNumber: 23
												}, void 0),
												folders.length > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
													"aria-hidden": "true",
													children: "·"
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1006,
													columnNumber: 25
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
													folders.length,
													" ",
													folders.length === 1 ? "subfolder" : "subfolders"
												] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1007,
													columnNumber: 25
												}, void 0)] }, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1005,
													columnNumber: 23
												}, void 0)
											]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 988,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 926,
										columnNumber: 17
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 915,
									columnNumber: 15
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [showNewFolder ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("form", {
										onSubmit: handleCreateFolderSubmit,
										className: "flex items-center gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
												type: "text",
												value: newFolderName,
												onChange: (e) => setNewFolderName(e.target.value),
												placeholder: "Subfolder name...",
												"aria-label": "New subfolder name",
												autoFocus: true,
												className: "px-3 py-1.5 rounded-lg text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-300 dark:border-white/15 focus:outline-none focus:border-blue-500 w-36 sm:w-44 placeholder:text-slate-400 dark:placeholder:text-slate-500"
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 1019,
												columnNumber: 21
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "submit",
												className: "px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500",
												children: "Add"
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 1028,
												columnNumber: 21
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => setShowNewFolder(false),
												className: "px-2 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
												children: "Cancel"
											}, void 0, false, {
												fileName: _jsxFileName$11,
												lineNumber: 1034,
												columnNumber: 21
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1018,
										columnNumber: 19
									}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => {
											setMyPdfsOpen(true);
											setShowNewFolder(true);
										},
										className: "inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderPlus, { className: "w-3.5 h-3.5 text-blue-600 dark:text-[#60a5fa]" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1051,
											columnNumber: 21
										}, void 0), "New Subfolder"]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1043,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => setMyPdfsOpen((v) => !v),
										"aria-expanded": myPdfsOpen,
										className: "btn-3d-prominent inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-bold text-white bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 shadow-[0_4px_14px_rgba(37,99,235,0.3)] hover:from-blue-500 hover:to-blue-700 transition-all whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: myPdfsOpen ? "Hide Files" : "Open Folder" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1062,
											columnNumber: 19
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ChevronDown, { className: `w-3.5 h-3.5 transition-transform duration-200 ${myPdfsOpen ? "rotate-180" : ""}` }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1063,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1056,
										columnNumber: 17
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1016,
									columnNumber: 15
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 914,
								columnNumber: 13
							}, void 0), myPdfsOpen && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "border-t border-slate-200/80 dark:border-white/[0.08] px-5 py-5 bg-slate-50/75 dark:bg-[#0b1120]/55 space-y-5 rounded-b-2xl",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "flex flex-wrap items-center gap-1.5",
										children: (documents.length > 0 || folders.length > 0) && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => setFilterMode("all"),
												className: `px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${filterMode === "all" ? "bg-blue-600 text-white" : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:bg-white/[0.08]"}`,
												children: [
													"All (",
													documents.length,
													")"
												]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1077,
												columnNumber: 25
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => setFilterMode("starred"),
												className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${filterMode === "starred" ? "bg-amber-500 text-slate-950" : "bg-white text-slate-700 border border-slate-200 hover:border-amber-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:border-amber-400/40"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Star, { className: `w-3.5 h-3.5 ${filterMode === "starred" ? "fill-slate-950" : "text-amber-500 dark:text-amber-400"}` }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1097,
														columnNumber: 27
													}, void 0),
													"Starred (",
													starredCount,
													")"
												]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1088,
												columnNumber: 25
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => setFilterMode("offline"),
												className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${filterMode === "offline" ? "bg-emerald-600 text-white" : "bg-white text-slate-700 border border-slate-200 hover:border-emerald-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:border-emerald-400/40"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(HardDrive, { className: `w-3.5 h-3.5 ${filterMode === "offline" ? "text-white" : "text-emerald-600 dark:text-emerald-400"}` }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1109,
														columnNumber: 27
													}, void 0),
													"Offline (",
													offlineCount,
													")"
												]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1100,
												columnNumber: 25
											}, void 0),
											folders.map((folder) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: "inline-flex items-center",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													onClick: () => setFilterMode(folder.id),
													className: `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${filterMode === folder.id ? "bg-blue-600 text-white" : "bg-white text-slate-700 border border-slate-200 hover:border-blue-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:border-blue-400/40"}`,
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Folder, { className: `w-3.5 h-3.5 ${filterMode === folder.id ? "text-white" : "text-blue-600 dark:text-blue-400"}` }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1123,
														columnNumber: 31
													}, void 0), folder.name]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1114,
													columnNumber: 29
												}, void 0), filterMode === folder.id && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													onClick: () => {
														onDeleteFolder(folder);
														setFilterMode("all");
													},
													title: "Delete subfolder",
													"aria-label": `Delete subfolder ${folder.name}`,
													className: "ml-1 p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-500/15",
													children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Trash2, { className: "w-3.5 h-3.5" }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1137,
														columnNumber: 33
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1127,
													columnNumber: 31
												}, void 0)]
											}, folder.id, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1113,
												columnNumber: 27
											}, void 0))
										] }, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1076,
											columnNumber: 23
										}, void 0)
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1074,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										role: "group",
										"aria-label": "Folder view layout",
										className: "inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]",
										children: FOLDER_VIEW_OPTIONS.map((opt) => {
											const active = viewMode === opt.id;
											return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => handleSelectViewMode(opt.id),
												title: opt.title,
												"aria-pressed": active,
												className: `inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${active ? "bg-white text-slate-900 shadow-2xs border border-slate-200 dark:bg-[#182849] dark:text-white dark:border-white/15" : "text-slate-600 hover:text-slate-900 hover:bg-white/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.06]"}`,
												children: [
													opt.id === "list" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(List, { className: "w-3.5 h-3.5" }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1167,
														columnNumber: 49
													}, void 0),
													opt.id === "grid" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LayoutGrid, { className: "w-3.5 h-3.5" }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1168,
														columnNumber: 49
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
														className: "hidden sm:inline",
														children: opt.label
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1169,
														columnNumber: 27
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
														className: "sm:hidden",
														children: opt.shortLabel
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1170,
														columnNumber: 27
													}, void 0)
												]
											}, opt.id, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1155,
												columnNumber: 25
											}, void 0);
										})
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1147,
										columnNumber: 19
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1073,
									columnNumber: 17
								}, void 0), filteredDocs.length === 0 ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "py-8 text-center space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1180,
											columnNumber: 21
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
											className: "text-sm font-semibold text-slate-700 dark:text-slate-300",
											children: searchQuery ? "No matching PDFs found" : `${myPdfsName} is empty`
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1181,
											columnNumber: 21
										}, void 0),
										searchQuery ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: () => onSearchChange(""),
											className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500",
											children: "Clear search"
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1187,
											columnNumber: 23
										}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: () => fileInputRef.current?.click(),
											className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Upload, { className: "w-3.5 h-3.5" }, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1200,
													columnNumber: 25
												}, void 0),
												"Upload PDF to ",
												myPdfsName
											]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1195,
											columnNumber: 23
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1179,
									columnNumber: 19
								}, void 0) : viewMode === "list" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-visible",
									children: filteredDocs.map((docItem) => {
										const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
										return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors first:rounded-t-xl last:rounded-b-xl",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												"data-no-3d": true,
												onClick: () => onOpenDocument(docItem),
												className: "flex items-center gap-3 min-w-0 flex-1 text-left group",
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "w-9 h-11 rounded-lg bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 overflow-hidden",
													children: docItem.thumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
														src: docItem.thumbnailDataUrl,
														alt: docItem.title,
														className: "w-full h-full object-contain p-0.5"
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1223,
														columnNumber: 33
													}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: "w-4 h-4 text-rose-500 dark:text-rose-400" }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1229,
														columnNumber: 33
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1221,
													columnNumber: 29
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "min-w-0 flex-1",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "font-display text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] truncate",
														children: docItem.title
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1233,
														columnNumber: 31
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
																docItem.pageCount,
																" ",
																docItem.pageCount === 1 ? "pg" : "pgs"
															] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1237,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1240,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: formatBytes$1(docItem.fileSize) }, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1241,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1242,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: docItem.cachedOffline ? "Offline" : "Drive" }, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1243,
																columnNumber: 33
															}, void 0),
															docItem.driveFileId && docItem.syncState === "synced" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1246,
																columnNumber: 37
															}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																className: "text-emerald-600 dark:text-emerald-400 font-semibold",
																children: docItem.lastPlatform === "android" ? "Drive (Android)" : "Drive"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1247,
																columnNumber: 37
															}, void 0)] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1245,
																columnNumber: 35
															}, void 0),
															folderName && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1254,
																columnNumber: 37
															}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																className: "text-blue-600 dark:text-blue-400 font-medium",
																children: folderName
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1255,
																columnNumber: 37
															}, void 0)] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1253,
																columnNumber: 35
															}, void 0)
														]
													}, void 0, true, {
														fileName: _jsxFileName$11,
														lineNumber: 1236,
														columnNumber: 31
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1232,
													columnNumber: 29
												}, void 0)]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1215,
												columnNumber: 27
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: "flex items-center gap-1 shrink-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onToggleStar(docItem),
														title: docItem.starred ? "Unstar" : "Star favorite",
														"aria-label": docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`,
														className: "p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Star, { className: `w-3.5 h-3.5 ${docItem.starred ? "fill-amber-400 text-amber-400" : ""}` }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1270,
															columnNumber: 31
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1263,
														columnNumber: 29
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onOpenDocument(docItem),
														className: "hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap",
														children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: "w-3 h-3" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1277,
															columnNumber: 31
														}, void 0), "View / Edit"]
													}, void 0, true, {
														fileName: _jsxFileName$11,
														lineNumber: 1272,
														columnNumber: 29
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onOpenInTool(docItem, "organizer"),
														title: "Organise & Compress",
														className: "hidden md:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/15 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Wrench, { className: "w-3.5 h-3.5" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1286,
															columnNumber: 31
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1280,
														columnNumber: 29
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onOpenInTool(docItem, "ai-studio"),
														title: "Offline OCR & Converter",
														className: "hidden md:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Sparkles, { className: "w-3.5 h-3.5" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1294,
															columnNumber: 31
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1288,
														columnNumber: 29
													}, void 0),
													/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onDownloadDocument(docItem),
														title: "Download PDF",
														className: "p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/15 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-3.5 h-3.5" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1302,
															columnNumber: 31
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1296,
														columnNumber: 29
													}, void 0),
													renderThreeDotsMenu(docItem, "down")
												]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1262,
												columnNumber: 27
											}, void 0)]
										}, docItem.id, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1211,
											columnNumber: 25
										}, void 0);
									})
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1207,
									columnNumber: 19
								}, void 0) : viewMode === "small" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5",
									children: filteredDocs.map((docItem) => {
										const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
										return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "card-3d rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] hover:border-blue-400 dark:hover:border-blue-400/40 p-2.5 flex flex-col items-center text-center relative overflow-visible transition-all",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "absolute top-1.5 left-1.5",
													children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onToggleStar(docItem),
														title: docItem.starred ? "Unstar" : "Star favorite",
														"aria-label": docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`,
														className: "p-1 rounded-md text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Star, { className: `w-3 h-3 ${docItem.starred ? "fill-amber-400 text-amber-400" : ""}` }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1328,
															columnNumber: 31
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1321,
														columnNumber: 29
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1320,
													columnNumber: 27
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "absolute top-1.5 right-1.5",
													children: renderThreeDotsMenu(docItem, "down", true)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1331,
													columnNumber: 27
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													"data-no-3d": true,
													onClick: () => onOpenDocument(docItem),
													className: "w-full pt-4 pb-1 flex flex-col items-center gap-2 group",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "w-11 h-14 rounded-lg bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 flex items-center justify-center overflow-hidden",
														children: docItem.thumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
															src: docItem.thumbnailDataUrl,
															alt: docItem.title,
															className: "w-full h-full object-contain p-0.5 transition-transform duration-200 group-hover:scale-105"
														}, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1343,
															columnNumber: 33
														}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: "w-5 h-5 text-rose-500 dark:text-rose-400" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1349,
															columnNumber: 33
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1341,
														columnNumber: 29
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
														className: "font-display text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] line-clamp-2 w-full leading-snug",
														children: docItem.title
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1352,
														columnNumber: 29
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1335,
													columnNumber: 27
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums truncate max-w-full",
													children: [
														docItem.pageCount,
														"p · ",
														formatBytes$1(docItem.fileSize),
														folderName ? ` · ${folderName}` : ""
													]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1356,
													columnNumber: 27
												}, void 0)
											]
										}, docItem.id, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1316,
											columnNumber: 25
										}, void 0);
									})
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1312,
									columnNumber: 19
								}, void 0) : viewMode === "medium" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5",
									children: filteredDocs.map((docItem) => {
										const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
										return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "card-3d rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] hover:border-blue-400 dark:hover:border-blue-400/40 p-3 flex flex-col items-center text-center relative overflow-visible transition-all",
											children: [
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "absolute top-2 left-2",
													children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onToggleStar(docItem),
														title: docItem.starred ? "Unstar" : "Star favorite",
														"aria-label": docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`,
														className: "p-1 rounded-lg bg-slate-100/90 dark:bg-[#0b1120]/80 text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors",
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Star, { className: `w-3.5 h-3.5 ${docItem.starred ? "fill-amber-400 text-amber-400" : ""}` }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1382,
															columnNumber: 31
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1375,
														columnNumber: 29
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1374,
													columnNumber: 27
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "absolute top-2 right-2",
													children: renderThreeDotsMenu(docItem, "down", true)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1385,
													columnNumber: 27
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													"data-no-3d": true,
													onClick: () => onOpenDocument(docItem),
													className: "w-full pt-5 pb-1.5 flex flex-col items-center gap-2.5 group",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "w-20 h-24 rounded-xl bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 flex items-center justify-center overflow-hidden",
														children: docItem.thumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
															src: docItem.thumbnailDataUrl,
															alt: docItem.title,
															className: "w-full h-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.03]"
														}, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1397,
															columnNumber: 33
														}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: "w-7 h-7 text-rose-500 dark:text-rose-400" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1403,
															columnNumber: 33
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1395,
														columnNumber: 29
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
														className: "font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] line-clamp-2 w-full leading-snug",
														children: docItem.title
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1406,
														columnNumber: 29
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1389,
													columnNumber: 27
												}, void 0),
												/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "flex flex-wrap items-center justify-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5",
													children: [
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
															docItem.pageCount,
															" ",
															docItem.pageCount === 1 ? "pg" : "pgs"
														] }, void 0, true, {
															fileName: _jsxFileName$11,
															lineNumber: 1412,
															columnNumber: 29
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
															"aria-hidden": "true",
															children: "·"
														}, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1415,
															columnNumber: 29
														}, void 0),
														/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: formatBytes$1(docItem.fileSize) }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1416,
															columnNumber: 29
														}, void 0),
														folderName && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
															"aria-hidden": "true",
															children: "·"
														}, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1419,
															columnNumber: 33
														}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
															className: "text-blue-600 dark:text-blue-400 font-medium truncate max-w-[90px]",
															children: folderName
														}, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1420,
															columnNumber: 33
														}, void 0)] }, void 0, true, {
															fileName: _jsxFileName$11,
															lineNumber: 1418,
															columnNumber: 31
														}, void 0)
													]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1411,
													columnNumber: 27
												}, void 0)
											]
										}, docItem.id, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1370,
											columnNumber: 25
										}, void 0);
									})
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1366,
									columnNumber: 19
								}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: viewMode === "large" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4",
									children: filteredDocs.map((docItem) => {
										const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
										const isLarge = viewMode === "large";
										return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "card-3d rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] overflow-visible flex flex-col hover:border-blue-400 dark:hover:border-blue-400/40 transition-all relative",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: `${isLarge ? "h-64" : "h-40"} bg-slate-100/80 dark:bg-[#0b1120]/80 border-b border-slate-100 dark:border-white/[0.06] relative overflow-hidden rounded-t-xl`,
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													"data-no-3d": true,
													onClick: () => onOpenDocument(docItem),
													"aria-label": `Open ${docItem.title}`,
													className: "w-full h-full flex items-center justify-center group cursor-pointer",
													children: docItem.thumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
														src: docItem.thumbnailDataUrl,
														alt: docItem.title,
														className: `h-full w-full object-contain ${isLarge ? "p-3" : "p-2"} transition-transform duration-200 group-hover:scale-[1.02]`
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1460,
														columnNumber: 33
													}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: `${isLarge ? "w-16 h-16" : "w-12 h-12"} rounded-xl bg-rose-50 border border-rose-200 dark:bg-rose-500/15 dark:border-rose-500/30 flex items-center justify-center`,
														children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: `${isLarge ? "w-8 h-8" : "w-6 h-6"} text-rose-500 dark:text-rose-400` }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1473,
															columnNumber: 35
														}, void 0)
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1468,
														columnNumber: 33
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1452,
													columnNumber: 29
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
													type: "button",
													onClick: () => onToggleStar(docItem),
													title: docItem.starred ? "Unstar" : "Star favorite",
													"aria-label": docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`,
													className: "absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 border border-slate-200 dark:bg-[#111c34]/90 dark:border-white/10 text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors",
													children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Star, { className: `w-3.5 h-3.5 ${docItem.starred ? "fill-amber-400 text-amber-400" : ""}` }, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1486,
														columnNumber: 31
													}, void 0)
												}, void 0, false, {
													fileName: _jsxFileName$11,
													lineNumber: 1479,
													columnNumber: 29
												}, void 0)]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1447,
												columnNumber: 27
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: `${isLarge ? "p-4" : "p-3.5"} flex-1 flex flex-col justify-between space-y-2.5`,
												children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														"data-no-3d": true,
														onClick: () => onOpenDocument(docItem),
														className: `text-left font-display ${isLarge ? "text-base" : "text-sm"} font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-[#60a5fa] line-clamp-1 block w-full`,
														children: docItem.title
													}, void 0, false, {
														fileName: _jsxFileName$11,
														lineNumber: 1496,
														columnNumber: 31
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums",
														children: [
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
																docItem.pageCount,
																" ",
																docItem.pageCount === 1 ? "pg" : "pgs"
															] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1507,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1510,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: formatBytes$1(docItem.fileSize) }, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1511,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1512,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: docItem.cachedOffline ? "Offline" : "Drive" }, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1513,
																columnNumber: 33
															}, void 0),
															docItem.driveFileId && docItem.syncState === "synced" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1516,
																columnNumber: 37
															}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																className: "text-emerald-600 dark:text-emerald-400 font-semibold",
																children: docItem.lastPlatform === "android" ? "Drive (Android)" : "Drive"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1517,
																columnNumber: 37
															}, void 0)] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1515,
																columnNumber: 35
															}, void 0),
															docItem.syncState === "syncing" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1524,
																columnNumber: 37
															}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																className: "text-blue-600 dark:text-blue-400 font-semibold",
																children: "Uploading..."
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1525,
																columnNumber: 37
															}, void 0)] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1523,
																columnNumber: 35
															}, void 0),
															docItem.syncState === "pending" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1530,
																columnNumber: 37
															}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																className: "text-amber-600 dark:text-amber-400 font-semibold",
																children: "Pending"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1531,
																columnNumber: 37
															}, void 0)] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1529,
																columnNumber: 35
															}, void 0),
															folderName && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																"aria-hidden": "true",
																children: "·"
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1536,
																columnNumber: 37
															}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
																className: "text-blue-600 dark:text-blue-400 font-medium",
																children: folderName
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1537,
																columnNumber: 37
															}, void 0)] }, void 0, true, {
																fileName: _jsxFileName$11,
																lineNumber: 1535,
																columnNumber: 35
															}, void 0)
														]
													}, void 0, true, {
														fileName: _jsxFileName$11,
														lineNumber: 1506,
														columnNumber: 31
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1495,
													columnNumber: 29
												}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
													className: "pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
														type: "button",
														onClick: () => onOpenDocument(docItem),
														className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: "w-3 h-3" }, void 0, false, {
															fileName: _jsxFileName$11,
															lineNumber: 1549,
															columnNumber: 33
														}, void 0), "View / Edit"]
													}, void 0, true, {
														fileName: _jsxFileName$11,
														lineNumber: 1544,
														columnNumber: 31
													}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
														className: "flex items-center gap-0.5",
														children: [
															docItem.driveWebViewLink && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
																href: docItem.driveWebViewLink,
																target: "_blank",
																rel: "noopener noreferrer",
																title: "Open in Google Drive",
																className: "btn-3d p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-500/15 transition-colors",
																children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3.5 h-3.5" }, void 0, false, {
																	fileName: _jsxFileName$11,
																	lineNumber: 1562,
																	columnNumber: 37
																}, void 0)
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1555,
																columnNumber: 35
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
																type: "button",
																onClick: () => onOpenInTool(docItem, "organizer"),
																title: "Organise & Compress",
																className: "p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/15 transition-colors",
																children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Wrench, { className: "w-3.5 h-3.5" }, void 0, false, {
																	fileName: _jsxFileName$11,
																	lineNumber: 1571,
																	columnNumber: 35
																}, void 0)
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1565,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
																type: "button",
																onClick: () => onOpenInTool(docItem, "ai-studio"),
																title: "Offline OCR & Converter",
																className: "p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors",
																children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Sparkles, { className: "w-3.5 h-3.5" }, void 0, false, {
																	fileName: _jsxFileName$11,
																	lineNumber: 1579,
																	columnNumber: 35
																}, void 0)
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1573,
																columnNumber: 33
															}, void 0),
															/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
																type: "button",
																onClick: () => onDownloadDocument(docItem),
																title: "Download PDF",
																className: "p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/15 transition-colors",
																children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-3.5 h-3.5" }, void 0, false, {
																	fileName: _jsxFileName$11,
																	lineNumber: 1587,
																	columnNumber: 35
																}, void 0)
															}, void 0, false, {
																fileName: _jsxFileName$11,
																lineNumber: 1581,
																columnNumber: 33
															}, void 0),
															renderThreeDotsMenu(docItem, "up")
														]
													}, void 0, true, {
														fileName: _jsxFileName$11,
														lineNumber: 1553,
														columnNumber: 31
													}, void 0)]
												}, void 0, true, {
													fileName: _jsxFileName$11,
													lineNumber: 1543,
													columnNumber: 29
												}, void 0)]
											}, void 0, true, {
												fileName: _jsxFileName$11,
												lineNumber: 1490,
												columnNumber: 27
											}, void 0)]
										}, docItem.id, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1443,
											columnNumber: 25
										}, void 0);
									})
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1432,
									columnNumber: 19
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1071,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 908,
							columnNumber: 11
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							"aria-labelledby": "docflow-faq-heading",
							className: `rounded-2xl bg-white dark:bg-[#111c34]/70 border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none overflow-hidden transition-all ${faqsOpen ? "lg:col-span-2" : ""}`,
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "px-5 py-4 flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center gap-3.5 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => setFaqsOpen((v) => !v),
										"aria-expanded": faqsOpen,
										"aria-label": "Toggle Frequently Asked Questions",
										className: "w-10 h-10 rounded-[10px] bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-[#818cf8] dark:hover:bg-indigo-500/25 flex items-center justify-center transition-colors shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CircleQuestionMark, { className: "w-5 h-5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1618,
											columnNumber: 19
										}, void 0)
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1611,
										columnNumber: 17
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											id: "docflow-faq-heading",
											onClick: () => setFaqsOpen((v) => !v),
											className: "font-display text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-[#818cf8] transition-colors text-left",
											children: "Frequently Asked Questions"
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1621,
											columnNumber: 19
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "font-mono text-[11px] text-slate-500 dark:text-[#64748b] tabular-nums mt-0.5",
											children: [DOCFLOW_FAQS.length, " questions documented & updated"]
										}, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 1629,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1620,
										columnNumber: 17
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1610,
									columnNumber: 15
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => setFaqsOpen((v) => !v),
									"aria-expanded": faqsOpen,
									className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-indigo-400 hover:bg-white dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: faqsOpen ? "Hide FAQ" : "Explore FAQ" }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1641,
										columnNumber: 17
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ChevronDown, { className: `w-3.5 h-3.5 transition-transform duration-200 ${faqsOpen ? "rotate-180" : ""}` }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1642,
										columnNumber: 17
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1635,
									columnNumber: 15
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1609,
								columnNumber: 13
							}, void 0), faqsOpen && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "border-t border-slate-200/80 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] px-5 bg-slate-50/70 dark:bg-[#0b1120]/45",
								children: DOCFLOW_FAQS.map((item, idx) => {
									const isItemOpen = openFaqIndex === idx;
									return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										"data-no-3d": true,
										onClick: () => setOpenFaqIndex(isItemOpen ? null : idx),
										"aria-expanded": isItemOpen,
										className: "w-full py-3.5 flex items-center justify-between gap-4 text-left",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
											className: "font-display text-sm font-semibold text-slate-900 dark:text-slate-100",
											children: item.question
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1661,
											columnNumber: 25
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ChevronDown, { className: `w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${isItemOpen ? "rotate-180" : ""}` }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1664,
											columnNumber: 25
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1654,
										columnNumber: 23
									}, void 0), isItemOpen && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
										className: "pb-4 text-sm text-slate-600 dark:text-[#94a3b8] leading-relaxed max-w-3xl",
										children: item.answer
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1671,
										columnNumber: 25
									}, void 0)] }, item.question, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1653,
										columnNumber: 21
									}, void 0);
								})
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1649,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 1603,
							columnNumber: 11
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 906,
						columnNumber: 9
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(SiteRatingWidget, { defaultName: userDisplayName }, void 0, false, {
						fileName: _jsxFileName$11,
						lineNumber: 1684,
						columnNumber: 9
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(GoogleAdSlot, {
						placement: "library",
						isOnline,
						isOwner
					}, void 0, false, {
						fileName: _jsxFileName$11,
						lineNumber: 1687,
						columnNumber: 9
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("nav", {
						"aria-label": "All Free PDF Tools & Features",
						className: "rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0f172a] p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex flex-wrap items-baseline justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
								className: "font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white",
								children: [
									"Explore All ",
									FEATURE_PAGES.length,
									" Free On-Device PDF Tools"
								]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1696,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
								children: "Every tool runs 100% locally in your browser with its own direct link and zero server uploads."
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1699,
								columnNumber: 15
							}, void 0)] }, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1695,
								columnNumber: 13
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
								href: "/tools",
								onClick: (e) => {
									if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
									e.preventDefault();
									onNavigateSection("tools");
								},
								className: "text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline",
								children: "Open Full Tools Suite →"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1703,
								columnNumber: 13
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 1694,
							columnNumber: 11
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4",
							children: DIRECTORY_CATEGORIES.map((category) => {
								const items = FEATURE_PAGES.filter((f) => f.category === category);
								if (items.length === 0) return null;
								return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500",
										children: category
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1721,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("ul", {
										className: "space-y-1",
										children: items.map((feat) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("li", { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
											href: feat.path,
											onClick: (e) => {
												if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
												if (!onNavigateFeature) return;
												e.preventDefault();
												onNavigateFeature(feat.slug);
											},
											className: "text-xs text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 hover:underline transition-colors",
											children: feat.shortLabel
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1727,
											columnNumber: 25
										}, void 0) }, feat.slug, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1726,
											columnNumber: 23
										}, void 0))
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1724,
										columnNumber: 19
									}, void 0)]
								}, category, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1720,
									columnNumber: 17
								}, void 0);
							})
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 1715,
							columnNumber: 11
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 1690,
						columnNumber: 9
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("footer", {
						className: "mt-auto pt-5 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-[#64748b]",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "123PDFWORLD © 2026 · All processing stays local in your browser" }, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 1750,
							columnNumber: 11
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex flex-wrap items-center gap-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/downloads",
									onClick: (e) => {
										e.preventDefault();
										onNavigateSection("downloads");
									},
									className: "inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Laptop, { className: "w-3.5 h-3.5 text-blue-600 dark:text-[#60a5fa]" }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1760,
										columnNumber: 15
									}, void 0), "Downloads"]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1752,
									columnNumber: 13
								}, void 0),
								onOpenDonate && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: onOpenDonate,
									className: "inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-semibold transition-colors",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Heart, { className: "w-3.5 h-3.5" }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1769,
										columnNumber: 17
									}, void 0), "Support / Donate"]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1764,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/support",
									onClick: (e) => {
										e.preventDefault();
										onNavigateLegal("support");
									},
									className: "text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors",
									children: "Support"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1773,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/about",
									onClick: (e) => {
										e.preventDefault();
										onNavigateLegal("about");
									},
									className: "text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors",
									children: "About & Team"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1783,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/privacy",
									onClick: (e) => {
										e.preventDefault();
										onNavigateLegal("privacy-policy");
									},
									className: "text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors",
									children: "Privacy Policy"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1793,
									columnNumber: 13
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: "/terms",
									onClick: (e) => {
										e.preventDefault();
										onNavigateLegal("terms-and-conditions");
									},
									className: "text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors",
									children: "Terms & Conditions"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1803,
									columnNumber: 13
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 1751,
							columnNumber: 11
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 1749,
						columnNumber: 9
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$11,
				lineNumber: 566,
				columnNumber: 7
			}, void 0),
			showUrlModal && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "bg-white dark:bg-[#111c34] rounded-2xl border border-slate-200 dark:border-white/12 shadow-2xl w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
							className: "font-display text-base font-bold text-slate-900 dark:text-white",
							children: "Import PDF from Public URL"
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 1822,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							onClick: () => setShowUrlModal(false),
							className: "text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
							children: "Close"
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 1825,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 1821,
						columnNumber: 13
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("form", {
						onSubmit: handleUrlSubmit,
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("label", {
									className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
									children: "Google Drive, Dropbox, or Direct PDF URL"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1835,
									columnNumber: 17
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
									type: "url",
									required: true,
									value: urlInput,
									onChange: (e) => setUrlInput(e.target.value),
									placeholder: "https://drive.google.com/file/d/.../view",
									className: "w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1838,
									columnNumber: 17
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 mt-1.5",
									children: "Ensure Google Drive or Dropbox sharing is set to “Anyone with the link”."
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1846,
									columnNumber: 17
								}, void 0)
							] }, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1834,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("label", {
								className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
								children: "Document Title (optional)"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1851,
								columnNumber: 17
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
								type: "text",
								value: urlTitle,
								onChange: (e) => setUrlTitle(e.target.value),
								placeholder: "e.g., Q4 Financial Report",
								className: "w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1854,
								columnNumber: 17
							}, void 0)] }, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1850,
								columnNumber: 15
							}, void 0),
							urlError && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300",
								children: urlError
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1863,
								columnNumber: 17
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center justify-end gap-2.5 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => setShowUrlModal(false),
									className: "px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/12 hover:bg-slate-100 dark:hover:bg-white/[0.06]",
									children: "Cancel"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1868,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "submit",
									disabled: importingUrl,
									className: "px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50",
									children: importingUrl ? "Importing..." : "Import PDF"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1875,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1867,
								columnNumber: 15
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 1833,
						columnNumber: 13
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$11,
					lineNumber: 1820,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$11,
				lineNumber: 1819,
				columnNumber: 9
			}, void 0),
			moveModalDoc && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Move document to folder",
				onClick: () => setMoveModalDoc(null),
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "bg-white dark:bg-[#111c34] rounded-2xl border border-slate-200 dark:border-white/12 shadow-2xl w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
								className: "font-display text-base font-bold text-slate-900 dark:text-white",
								children: "Move to Folder"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1903,
								columnNumber: 17
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5",
								children: moveModalDoc.title
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1906,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 1902,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							onClick: () => setMoveModalDoc(null),
							"aria-label": "Close move modal",
							className: "p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1916,
								columnNumber: 17
							}, void 0)
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 1910,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 1901,
						columnNumber: 13
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "space-y-1.5 max-h-60 overflow-y-auto",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => {
									onMoveToFolder(moveModalDoc, "");
									setMoveModalDoc(null);
								},
								className: `w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left text-sm font-semibold transition-colors ${!moveModalDoc.folderId ? "bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-500/15 dark:border-blue-400/40 dark:text-blue-300" : "bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-white dark:bg-white/[0.03] dark:border-white/[0.08] dark:text-slate-200 dark:hover:border-blue-400/40 dark:hover:bg-white/[0.07]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "inline-flex items-center gap-2.5 truncate",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1935,
										columnNumber: 21
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "truncate",
										children: [myPdfsName, " (Main Folder)"]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1936,
										columnNumber: 21
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1934,
									columnNumber: 19
								}, void 0), !moveModalDoc.folderId && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Check, { className: "w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1938,
									columnNumber: 46
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1922,
								columnNumber: 17
							}, void 0), folders.map((folder) => {
								const isCurrent = moveModalDoc.folderId === folder.id;
								return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => {
										onMoveToFolder(moveModalDoc, folder.id);
										setMoveModalDoc(null);
									},
									className: `w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left text-sm font-semibold transition-colors ${isCurrent ? "bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-500/15 dark:border-blue-400/40 dark:text-blue-300" : "bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-white dark:bg-white/[0.03] dark:border-white/[0.08] dark:text-slate-200 dark:hover:border-blue-400/40 dark:hover:bg-white/[0.07]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "inline-flex items-center gap-2.5 truncate",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Folder, { className: "w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1958,
											columnNumber: 25
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
											className: "truncate",
											children: folder.name
										}, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 1959,
											columnNumber: 25
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 1957,
										columnNumber: 23
									}, void 0), isCurrent && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Check, { className: "w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1961,
										columnNumber: 37
									}, void 0)]
								}, folder.id, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1944,
									columnNumber: 21
								}, void 0);
							})]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 1921,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("form", {
							onSubmit: (e) => {
								e.preventDefault();
								const trimmed = moveNewFolderName.trim();
								if (!trimmed) return;
								onCreateFolder(trimmed, "#2563EB");
								setMoveNewFolderName("");
							},
							className: "pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("label", {
								className: "block text-xs font-semibold text-slate-600 dark:text-slate-400",
								children: "Or create a new subfolder"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 1977,
								columnNumber: 17
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
									type: "text",
									value: moveNewFolderName,
									onChange: (e) => setMoveNewFolderName(e.target.value),
									placeholder: "e.g., Invoices, Receipts...",
									maxLength: 80,
									className: "flex-1 px-3 py-2 rounded-xl text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 1981,
									columnNumber: 19
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "submit",
									disabled: !moveNewFolderName.trim(),
									className: "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderPlus, { className: "w-3.5 h-3.5" }, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 1994,
										columnNumber: 21
									}, void 0), "Add"]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 1989,
									columnNumber: 19
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 1980,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 1967,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 1920,
						columnNumber: 13
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$11,
					lineNumber: 1897,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$11,
				lineNumber: 1890,
				columnNumber: 9
			}, void 0),
			shareModalDoc && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Share document",
				onClick: () => setShareModalDoc(null),
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "bg-white dark:bg-[#111c34] rounded-2xl border border-slate-200 dark:border-white/12 shadow-2xl w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100",
					onClick: (e) => e.stopPropagation(),
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
								className: "font-display text-base font-bold text-slate-900 dark:text-white",
								children: "Share PDF"
							}, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 2019,
								columnNumber: 17
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5",
								children: [
									shareModalDoc.title,
									" · ",
									shareModalDoc.pageCount,
									" ",
									shareModalDoc.pageCount === 1 ? "page" : "pages",
									" ·",
									" ",
									formatBytes$1(shareModalDoc.fileSize)
								]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 2022,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 2018,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							onClick: () => setShareModalDoc(null),
							"aria-label": "Close share modal",
							className: "p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
								fileName: _jsxFileName$11,
								lineNumber: 2034,
								columnNumber: 17
							}, void 0)
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 2028,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 2017,
						columnNumber: 13
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "p-5 space-y-4",
						children: [shareModalDoc.driveWebViewLink ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("label", {
									className: "block text-xs font-semibold text-slate-700 dark:text-slate-300",
									children: "Google Drive Link"
								}, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 2041,
									columnNumber: 19
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
										type: "text",
										readOnly: true,
										value: shareModalDoc.driveWebViewLink,
										className: "flex-1 px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 truncate"
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 2045,
										columnNumber: 21
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => void handleCopyShareLink(shareModalDoc.driveWebViewLink),
										className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 whitespace-nowrap",
										children: copiedShareLink ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Check, { className: "w-3.5 h-3.5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 2058,
											columnNumber: 27
										}, void 0), "Copied"] }, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 2057,
											columnNumber: 25
										}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Copy, { className: "w-3.5 h-3.5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 2063,
											columnNumber: 27
										}, void 0), "Copy Link"] }, void 0, true, {
											fileName: _jsxFileName$11,
											lineNumber: 2062,
											columnNumber: 25
										}, void 0)
									}, void 0, false, {
										fileName: _jsxFileName$11,
										lineNumber: 2051,
										columnNumber: 21
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 2044,
									columnNumber: 19
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex flex-wrap items-center gap-2 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: shareModalDoc.driveWebViewLink,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:hover:bg-emerald-500/25",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3.5 h-3.5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 2076,
											columnNumber: 23
										}, void 0), "Manage Access in Drive"]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 2070,
										columnNumber: 21
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: `mailto:?subject=${encodeURIComponent(shareModalDoc.title)}&body=${encodeURIComponent(`View "${shareModalDoc.title}" here: ${shareModalDoc.driveWebViewLink}`)}`,
										className: "btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12]",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Share2, { className: "w-3.5 h-3.5" }, void 0, false, {
											fileName: _jsxFileName$11,
											lineNumber: 2083,
											columnNumber: 23
										}, void 0), "Share via Email"]
									}, void 0, true, {
										fileName: _jsxFileName$11,
										lineNumber: 2079,
										columnNumber: 21
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$11,
									lineNumber: 2069,
									columnNumber: 19
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 2040,
							columnNumber: 17
						}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-600 dark:text-slate-300 leading-relaxed",
							children: "This PDF is stored privately on your device with no public URL. Download the PDF file to attach it to email, WhatsApp, or chat, or connect Google Drive to create a shareable link."
						}, void 0, false, {
							fileName: _jsxFileName$11,
							lineNumber: 2089,
							columnNumber: 17
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "pt-2 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-end gap-2",
							children: [!driveConnected && isOnline && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => {
									setShareModalDoc(null);
									onConnectDrive();
								},
								className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:text-slate-200 dark:bg-white/[0.05] dark:border-white/12 dark:hover:border-blue-400/50 dark:hover:text-white",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(HardDrive, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 2104,
									columnNumber: 21
								}, void 0), "Connect Drive"]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 2096,
								columnNumber: 19
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => {
									onDownloadDocument(shareModalDoc);
									setShareModalDoc(null);
								},
								className: "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$11,
									lineNumber: 2116,
									columnNumber: 19
								}, void 0), "Download PDF to Share"]
							}, void 0, true, {
								fileName: _jsxFileName$11,
								lineNumber: 2108,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$11,
							lineNumber: 2094,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$11,
						lineNumber: 2038,
						columnNumber: 13
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$11,
					lineNumber: 2013,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$11,
				lineNumber: 2006,
				columnNumber: 9
			}, void 0)
		]
	}, void 0, true, {
		fileName: _jsxFileName$11,
		lineNumber: 555,
		columnNumber: 5
	}, void 0);
};
// src/hooks/usePWAInstall.ts
function useOnlineStatus() {
	const [isOnline, setIsOnline] = (0, import_react.useState)(typeof navigator !== "undefined" ? navigator.onLine : true);
	(0, import_react.useEffect)(() => {
		const handleOnline = () => setIsOnline(true);
		const handleOffline = () => setIsOnline(false);
		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);
		return () => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		};
	}, []);
	return isOnline;
}
// src/components/PWAInstallButton.tsx
var _jsxFileName$10 = "/app/applet/src/components/PWAInstallButton.tsx";
var OfflineIndicator = () => {
	if (useOnlineStatus()) return null;
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg",
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(WifiOff, { className: "w-3.5 h-3.5 shrink-0" }, void 0, false, {
			fileName: _jsxFileName$10,
			lineNumber: 485,
			columnNumber: 7
		}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Offline Mode — Standalone PDF Reader active" }, void 0, false, {
			fileName: _jsxFileName$10,
			lineNumber: 486,
			columnNumber: 7
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName$10,
		lineNumber: 484,
		columnNumber: 5
	}, void 0);
};
// src/components/GoogleSignInButton.tsx
var _jsxFileName$9 = "/app/applet/src/components/GoogleSignInButton.tsx";
/**
* Official multi-color Google Drive triangle icon.
*/
var GoogleDriveLogo = ({ className = "w-4 h-4" }) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
	xmlns: "http://www.w3.org/2000/svg",
	viewBox: "0 0 87.3 78",
	className: `block shrink-0 ${className}`,
	"aria-hidden": "true",
	children: [
		/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
			d: "m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z",
			fill: "#0066da"
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 23,
			columnNumber: 5
		}, void 0),
		/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
			d: "m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z",
			fill: "#00ac47"
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 27,
			columnNumber: 5
		}, void 0),
		/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
			d: "m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z",
			fill: "#ea4335"
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 31,
			columnNumber: 5
		}, void 0),
		/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
			d: "m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z",
			fill: "#00832d"
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 35,
			columnNumber: 5
		}, void 0),
		/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
			d: "m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z",
			fill: "#2684fc"
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 39,
			columnNumber: 5
		}, void 0),
		/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
			d: "m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z",
			fill: "#ffba00"
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 43,
			columnNumber: 5
		}, void 0)
	]
}, void 0, true, {
	fileName: _jsxFileName$9,
	lineNumber: 17,
	columnNumber: 3
}, void 0);
/**
* Connect Google / Google Drive button preserving official brand icons.
*/
var GoogleSignInButton = ({ onClick, label = "Connect Drive", disabled = false, compact = false, icon = "google", tone = "auto", className = "" }) => {
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
		type: "button",
		onClick,
		disabled,
		className: `inline-flex items-center justify-center gap-2 rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tone === "dark" ? "bg-white/[0.04] text-[#f8fafc] border border-blue-500/40 hover:bg-white/[0.09] hover:border-blue-400/70" : tone === "light" ? "bg-white text-slate-800 border border-slate-300 shadow-xs hover:bg-slate-50 hover:border-blue-400" : "bg-white text-slate-800 border border-slate-200 shadow-xs hover:bg-slate-50 hover:border-blue-400 dark:bg-white/[0.04] dark:text-[#f8fafc] dark:border-blue-500/40 dark:hover:bg-white/[0.09] dark:hover:border-blue-400/70"} ${compact ? "px-3.5 py-2 text-xs" : "px-4 py-2.5 text-sm"} ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
			className: "w-4 h-4 shrink-0 flex items-center justify-center",
			"aria-hidden": "true",
			children: icon === "drive" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(GoogleDriveLogo, { className: "w-4 h-4" }, void 0, false, {
				fileName: _jsxFileName$9,
				lineNumber: 80,
				columnNumber: 11
			}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("svg", {
				version: "1.1",
				xmlns: "http://www.w3.org/2000/svg",
				viewBox: "0 0 48 48",
				className: "w-full h-full block",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						fill: "#EA4335",
						d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
					}, void 0, false, {
						fileName: _jsxFileName$9,
						lineNumber: 88,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						fill: "#4285F4",
						d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
					}, void 0, false, {
						fileName: _jsxFileName$9,
						lineNumber: 92,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						fill: "#FBBC05",
						d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
					}, void 0, false, {
						fileName: _jsxFileName$9,
						lineNumber: 96,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						fill: "#34A853",
						d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
					}, void 0, false, {
						fileName: _jsxFileName$9,
						lineNumber: 100,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("path", {
						fill: "none",
						d: "M0 0h48v48H0z"
					}, void 0, false, {
						fileName: _jsxFileName$9,
						lineNumber: 104,
						columnNumber: 13
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$9,
				lineNumber: 82,
				columnNumber: 11
			}, void 0)
		}, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 78,
			columnNumber: 7
		}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: label }, void 0, false, {
			fileName: _jsxFileName$9,
			lineNumber: 108,
			columnNumber: 7
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName$9,
		lineNumber: 70,
		columnNumber: 5
	}, void 0);
};
// src/components/ConfirmActionModal.tsx
var _jsxFileName$8 = "/app/applet/src/components/ConfirmActionModal.tsx";
var ConfirmActionModal = ({ request, busy = false, onConfirm, onCancel }) => {
	if (!request) return null;
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "fixed inset-0 z-[60] bg-slate-950/50 flex items-center justify-center p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "confirm-modal-title",
		children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
			className: "bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: `w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${request.destructive ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"}`,
							children: request.destructive ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(TriangleAlert, { className: "w-4 h-4" }, void 0, false, {
								fileName: _jsxFileName$8,
								lineNumber: 46,
								columnNumber: 17
							}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(HardDrive, { className: "w-4 h-4" }, void 0, false, {
								fileName: _jsxFileName$8,
								lineNumber: 48,
								columnNumber: 17
							}, void 0)
						}, void 0, false, {
							fileName: _jsxFileName$8,
							lineNumber: 38,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
							id: "confirm-modal-title",
							className: "text-sm font-semibold text-slate-900",
							children: request.title
						}, void 0, false, {
							fileName: _jsxFileName$8,
							lineNumber: 51,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$8,
						lineNumber: 37,
						columnNumber: 11
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: onCancel,
						disabled: busy,
						className: "p-1 text-slate-400 hover:text-slate-700 rounded-md",
						"aria-label": "Close",
						children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
							fileName: _jsxFileName$8,
							lineNumber: 62,
							columnNumber: 13
						}, void 0)
					}, void 0, false, {
						fileName: _jsxFileName$8,
						lineNumber: 55,
						columnNumber: 11
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$8,
					lineNumber: 36,
					columnNumber: 9
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
						className: "text-xs text-slate-600 leading-relaxed",
						children: request.description
					}, void 0, false, {
						fileName: _jsxFileName$8,
						lineNumber: 67,
						columnNumber: 11
					}, void 0), request.items && request.items.length > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "bg-slate-50 border border-slate-200 rounded-lg p-3 max-h-36 overflow-y-auto space-y-1",
						children: request.items.map((item, idx) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "text-xs font-medium text-slate-800 truncate",
							children: item
						}, `${item}_${idx}`, false, {
							fileName: _jsxFileName$8,
							lineNumber: 71,
							columnNumber: 17
						}, void 0))
					}, void 0, false, {
						fileName: _jsxFileName$8,
						lineNumber: 69,
						columnNumber: 13
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$8,
					lineNumber: 66,
					columnNumber: 9
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: onCancel,
						disabled: busy,
						className: "px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-50",
						children: request.cancelLabel || "Cancel"
					}, void 0, false, {
						fileName: _jsxFileName$8,
						lineNumber: 80,
						columnNumber: 11
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: onConfirm,
						disabled: busy,
						className: `px-3.5 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-50 ${request.destructive ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`,
						children: busy ? "Working..." : request.confirmLabel
					}, void 0, false, {
						fileName: _jsxFileName$8,
						lineNumber: 88,
						columnNumber: 11
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$8,
					lineNumber: 79,
					columnNumber: 9
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$8,
			lineNumber: 35,
			columnNumber: 7
		}, void 0)
	}, void 0, false, {
		fileName: _jsxFileName$8,
		lineNumber: 29,
		columnNumber: 5
	}, void 0);
};
// \0stub:src/components/DriveConnectModal.tsx
function DriveConnectModal() {
	return null;
}
// src/lib/usbTokenBridge.ts
var DOCFLOW_USB_BRIDGE_URL = "http://127.0.0.1:47219";
/**
* Known USB Digital Signature (DSC) / Smart Card / PKCS#11 token vendors
* widely used on Windows & Linux (ePass2003, ProxKey, Watchdata, SafeNet, YubiKey, Gemalto, ACS, etc.).
*/
var KNOWN_USB_DSC_VENDORS = [
	{
		vendorId: 2414,
		brand: "Feitian / ePass2003",
		models: "ePass2003, ePass2003Auto, HyperPKI"
	},
	{
		vendorId: 5692,
		brand: "Watchdata / ProxKey",
		models: "WD ProxKey, Watchdata DSC Token"
	},
	{
		vendorId: 1321,
		brand: "SafeNet / Thales",
		models: "eToken 5110, Aladdin eToken PRO"
	},
	{
		vendorId: 4176,
		brand: "Yubico",
		models: "YubiKey 5 / PIV Smart Card"
	},
	{
		vendorId: 2278,
		brand: "Gemalto / Thales",
		models: "IDPrime, USB Shell Token"
	},
	{
		vendorId: 1839,
		brand: "ACS Smart Card",
		models: "ACR38 / ACR39 / CryptoMate"
	},
	{
		vendorId: 1423,
		brand: "Alcor Micro CCID",
		models: "Smart Card / DSC Token Reader"
	},
	{
		vendorId: 1254,
		brand: "Identiv / SCM",
		models: "uTrust / SCR Smart Card Reader"
	},
	{
		vendorId: 1899,
		brand: "HID Omnikey",
		models: "Omnikey Smart Card Token"
	},
	{
		vendorId: 8352,
		brand: "Nitrokey",
		models: "Nitrokey Pro / HSM / Start"
	},
	{
		vendorId: 9601,
		brand: "TrustKey / Moser Baer",
		models: "USB DSC Hardware Token"
	},
	{
		vendorId: 6724,
		brand: "VASCO / Digipass",
		models: "Smart Card Crypto Token"
	},
	{
		vendorId: 3523,
		brand: "Athena / Bit4id",
		models: "ASEKey / miniLector DSC"
	}
];
function getNavigatorUsb() {
	if (typeof navigator === "undefined") return void 0;
	return navigator.usb;
}
function classifyUsbDevice(dev) {
	const known = KNOWN_USB_DSC_VENDORS.find((v) => v.vendorId === dev.vendorId);
	const hasCcidInterface = Boolean(dev.configuration?.interfaces?.some((iface) => iface.alternates?.some((alt) => alt.interfaceClass === 11)));
	if (!known && !hasCcidInterface) {
		const prod = (dev.productName || "").toLowerCase();
		const mfg = (dev.manufacturerName || "").toLowerCase();
		if (!/token|smart|card|ccid|epass|proxkey|watchdata|dsc|pkcs|yubikey|safenet|gemalto|crypto/.test(`${prod} ${mfg}`)) return null;
	}
	return {
		id: `usb_${dev.vendorId.toString(16)}_${dev.productId.toString(16)}_${dev.serialNumber || "0"}`,
		vendorId: dev.vendorId,
		productId: dev.productId,
		productName: dev.productName || known?.models || "USB Digital Signature Token",
		manufacturerName: dev.manufacturerName || known?.brand || "Smart Card CCID",
		brandLabel: known?.brand || "CCID Smart Card Token",
		serialNumber: dev.serialNumber || void 0,
		source: "webusb"
	};
}
function isWebUsbSupported() {
	return Boolean(getNavigatorUsb());
}
/**
* Lists already-authorized WebUSB smart card / DSC hardware tokens connected right now.
*/
async function getConnectedWebUsbTokens() {
	const usb = getNavigatorUsb();
	if (!usb) return [];
	try {
		const devices = await usb.getDevices();
		const matched = [];
		for (const d of devices) {
			const info = classifyUsbDevice(d);
			if (info) matched.push(info);
		}
		return matched;
	} catch {
		return [];
	}
}
/**
* Prompts the browser's native USB device picker filtered specifically to Smart Card CCID (0x0B)
* and known DSC USB tokens so hot-plug auto-detection works whenever that token is connected.
*/
async function requestUsbTokenBrowserPermission() {
	const usb = getNavigatorUsb();
	if (!usb) throw new Error("WebUSB is available in Chrome, Edge, and Brave desktop browsers. Use the Local USB Token Service for full automatic OS detection.");
	const filters = [{ classCode: 11 }, ...KNOWN_USB_DSC_VENDORS.map((v) => ({ vendorId: v.vendorId }))];
	const dev = await usb.requestDevice({ filters });
	return classifyUsbDevice(dev) || {
		id: `usb_${dev.vendorId.toString(16)}_${dev.productId.toString(16)}_${dev.serialNumber || "0"}`,
		vendorId: dev.vendorId,
		productId: dev.productId,
		productName: dev.productName || "USB Token",
		manufacturerName: dev.manufacturerName || "USB Hardware Token",
		brandLabel: "USB DSC Token",
		serialNumber: dev.serialNumber || void 0,
		source: "webusb"
	};
}
function uint8ToBase64(bytes) {
	let bin = "";
	for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
	return btoa(bin);
}
function base64ToUint8(b64) {
	const clean = b64.replace(/\s+/g, "");
	const bin = atob(clean);
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}
async function fetchBridgeJson(path, init = {}, timeoutMs = 1800) {
	if (typeof fetch === "undefined") return null;
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const resp = await fetch(`${DOCFLOW_USB_BRIDGE_URL}${path}`, {
			...init,
			signal: controller.signal,
			mode: "cors",
			credentials: "omit"
		});
		if (!resp.ok) return null;
		return await resp.json();
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}
async function queryUsbTokenBridge() {
	const native = getDocFlowNative();
	if (native?.usbTokens) try {
		const certResp = await native.usbTokens.listCertificates();
		const certs = (certResp?.certificates || []).sort((a, b) => {
			if (a.isHardwareToken !== b.isHardwareToken) return a.isHardwareToken ? -1 : 1;
			return a.commonName.localeCompare(b.commonName);
		});
		const readers = (certResp?.usbReaders || []).map((r, idx) => ({
			id: `native_reader_${idx}_${r.name}`,
			vendorId: 0,
			productId: 0,
			productName: r.name,
			manufacturerName: r.vendor || "System Smart Card Reader",
			brandLabel: r.vendor || "USB Token Reader",
			source: "local-bridge"
		}));
		return {
			connected: true,
			platform: native.platform === "win32" ? "windows" : native.platform || "desktop",
			certificates: certs,
			readers
		};
	} catch {
		return {
			connected: true,
			platform: native.platform === "win32" ? "windows" : native.platform || "desktop",
			certificates: [],
			readers: []
		};
	}
	const status = await fetchBridgeJson("/status", { method: "GET" }, 1800);
	if (!status?.ok) return {
		connected: false,
		platform: "",
		certificates: [],
		readers: []
	};
	const certResp = await fetchBridgeJson("/certificates", { method: "GET" }, 1e4);
	const rawCerts = certResp?.certificates;
	const certs = [...Array.isArray(rawCerts) ? rawCerts : rawCerts && typeof rawCerts === "object" ? [rawCerts] : []].sort((a, b) => {
		if (a.isHardwareToken !== b.isHardwareToken) return a.isHardwareToken ? -1 : 1;
		return (a.commonName || "").localeCompare(b.commonName || "");
	});
	const rawReaders = certResp?.usbReaders;
	const readers = (Array.isArray(rawReaders) ? rawReaders : rawReaders && typeof rawReaders === "object" ? [rawReaders] : []).map((r, idx) => ({
		id: `bridge_reader_${idx}_${r.name}`,
		vendorId: 0,
		productId: 0,
		productName: r.name,
		manufacturerName: r.vendor || "System Smart Card Reader",
		brandLabel: r.vendor || "USB Token Reader",
		source: "local-bridge"
	}));
	return {
		connected: true,
		platform: status.platform || "desktop",
		certificates: certs,
		readers
	};
}
/**
* Signs the DER-encoded CMS SignedAttributes bytes using the hardware USB token's
* non-exportable RSA private key (SHA256-RSA-PKCS) via the native desktop app or local USB bridge.
*/
async function signAttrsWithUsbTokenBridge(params) {
	const native = getDocFlowNative();
	if (native?.usbTokens) {
		const res = await native.usbTokens.signAttrs({
			thumbprint: params.thumbprint,
			attrsDerB64: uint8ToBase64(params.dataToSign),
			pin: params.pin || "",
			slotId: params.slotId || "",
			keyId: params.keyId || ""
		});
		if (!res?.ok || !res.signatureB64) throw new Error(res?.error || "USB Token signing failed. Check that your USB DSC token is connected and your token PIN is correct.");
		return base64ToUint8(res.signatureB64);
	}
	const b64Payload = uint8ToBase64(params.dataToSign);
	let resp;
	try {
		resp = await fetch(`${DOCFLOW_USB_BRIDGE_URL}/sign-raw`, {
			method: "POST",
			mode: "cors",
			credentials: "omit",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				thumbprint: params.thumbprint,
				dataB64: b64Payload,
				attrsDerB64: b64Payload,
				pin: params.pin || "",
				slotId: params.slotId || "",
				keyId: params.keyId || ""
			})
		});
	} catch {
		throw new Error("Cannot reach 123PDFWORLD USB Token Service on http://127.0.0.1:47219. Start the USB Token Service (or open 123PDFWORLD Reader) and try again.");
	}
	const json = await resp.json().catch(() => null);
	if (!resp.ok || !json?.ok || !json.signatureB64) throw new Error(json?.error || "USB Token signing failed. Check that your USB DSC token is connected and your token PIN is correct.");
	return base64ToUint8(json.signatureB64);
}
/**
* Produces a complete detached RFC 5652 PKCS#7 / CMS signature directly via Windows native
* CryptoAPI/CNG `SignedCms` (embeds full X.509 certificate chain and works with all Indian
* USB DSC CSP/KSP tokens such as ePass2003, ProxKey, Watchdata, mToken, and SafeNet).
* Returns null on non-Windows platforms so the caller falls back to `signAttrsWithUsbTokenBridge`.
*/
async function signCmsDetachedWithUsbTokenBridge(params) {
	const native = getDocFlowNative();
	if (native?.usbTokens?.signCms) {
		if (native.platform !== "win32") return null;
		const res = await native.usbTokens.signCms({
			thumbprint: params.thumbprint,
			dataBytes: params.signedBytes,
			pin: params.pin || ""
		});
		if (res?.ok && res.cmsDerB64) return base64ToUint8(res.cmsDerB64);
		const errMsg = res?.error || "";
		if (errMsg.includes("UNSUPPORTED_CMS_PLATFORM")) return null;
		if (/cancelled|Incorrect USB Token PIN|locked\/blocked/i.test(errMsg)) throw new Error(errMsg);
		throw new Error(errMsg || "USB Token PKCS#7 signing failed. Ensure your USB DSC token is plugged in and your token PIN is correct.");
	}
	try {
		const resp = await fetch(`${DOCFLOW_USB_BRIDGE_URL}/sign-cms`, {
			method: "POST",
			mode: "cors",
			credentials: "omit",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				thumbprint: params.thumbprint,
				dataB64: uint8ToBase64(params.signedBytes),
				pin: params.pin || ""
			})
		});
		if (resp.status === 404) return null;
		const json = await resp.json().catch(() => null);
		if (resp.ok && json?.ok && json.cmsDerB64) return base64ToUint8(json.cmsDerB64);
		const errMsg = json?.error || "";
		if (errMsg.includes("UNSUPPORTED_CMS_PLATFORM")) return null;
		if (errMsg) throw new Error(errMsg);
		return null;
	} catch (err) {
		if (err instanceof Error && !/Failed to fetch|NetworkError|Load failed/i.test(err.message)) throw err;
		return null;
	}
}
/**
* Converts a live UsbTokenCertificate into the StoredDigitalIdentity view shape
* used by DocFlow's certificate stamp preview and PKCS#7 PDF embedder.
*/
function usbCertToDigitalIdentity(cert) {
	return {
		id: `usbtoken_${cert.thumbprint}`,
		commonName: cert.commonName || "USB Token Signer",
		email: cert.email || "",
		organization: cert.organization || cert.tokenLabel || "",
		country: cert.country || "",
		issuerName: cert.issuerName || cert.providerName || "Hardware DSC CA",
		serialHex: cert.serialHex || "",
		fingerprintSha256: cert.fingerprintSha256 || cert.thumbprint,
		validFromIso: cert.validFromIso || "",
		validToIso: cert.validToIso || "",
		source: "usb-token",
		certDerB64: cert.certDerB64,
		privateKeyPkcs8B64: "",
		createdAtMs: Date.now()
	};
}
/**
* React hook that automatically detects USB DSC tokens when plugged in or unplugged,
* combining browser WebUSB hot-plug events with the local DocFlow USB Token Bridge.
*/
function useUsbTokenAutoDetect(enabled = true) {
	const [bridgeConnected, setBridgeConnected] = (0, import_react.useState)(false);
	const [bridgePlatform, setBridgePlatform] = (0, import_react.useState)("");
	const [usbDevices, setUsbDevices] = (0, import_react.useState)([]);
	const [certificates, setCertificates] = (0, import_react.useState)([]);
	const [scanning, setScanning] = (0, import_react.useState)(false);
	const [lastEventMessage, setLastEventMessage] = (0, import_react.useState)("");
	const prevCertCountRef = (0, import_react.useRef)(0);
	const prevHardwareCountRef = (0, import_react.useRef)(0);
	const inFlightRef = (0, import_react.useRef)(false);
	const refreshNow = (0, import_react.useCallback)(async () => {
		if (!enabled || inFlightRef.current) return;
		inFlightRef.current = true;
		setScanning(true);
		try {
			const [webUsbDevs, bridge] = await Promise.all([getConnectedWebUsbTokens(), queryUsbTokenBridge()]);
			const mergedDevices = [...bridge.readers];
			for (const wd of webUsbDevs) if (!mergedDevices.some((m) => m.productName === wd.productName)) mergedDevices.push(wd);
			setBridgeConnected(bridge.connected);
			setBridgePlatform(bridge.platform);
			setUsbDevices(mergedDevices);
			setCertificates(bridge.certificates);
			const hwCertCount = bridge.certificates.filter((c) => c.isHardwareToken).length;
			const totalCertCount = bridge.certificates.length;
			if (hwCertCount > prevHardwareCountRef.current) {
				const first = bridge.certificates.find((c) => c.isHardwareToken);
				setLastEventMessage(first ? `USB DSC token detected: ${first.commonName} (${first.tokenLabel || first.providerName})` : "USB DSC token certificate detected");
			} else if (totalCertCount < prevCertCountRef.current && prevCertCountRef.current > 0) setLastEventMessage("USB token disconnected");
			prevHardwareCountRef.current = hwCertCount;
			prevCertCountRef.current = totalCertCount;
		} finally {
			setScanning(false);
			inFlightRef.current = false;
		}
	}, [enabled]);
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		refreshNow();
		const interval = window.setInterval(() => {
			if (document.visibilityState === "visible") refreshNow();
		}, 3500);
		const onFocus = () => {
			refreshNow();
		};
		window.addEventListener("focus", onFocus);
		const usb = getNavigatorUsb();
		const onUsbConnect = (ev) => {
			const info = classifyUsbDevice(ev.device);
			if (info) setLastEventMessage(`USB token connected: ${info.brandLabel}`);
			setTimeout(() => void refreshNow(), 800);
		};
		const onUsbDisconnect = () => {
			setLastEventMessage("USB token removed");
			setTimeout(() => void refreshNow(), 400);
		};
		if (usb) {
			usb.addEventListener("connect", onUsbConnect);
			usb.addEventListener("disconnect", onUsbDisconnect);
		}
		return () => {
			window.clearInterval(interval);
			window.removeEventListener("focus", onFocus);
			if (usb) {
				usb.removeEventListener("connect", onUsbConnect);
				usb.removeEventListener("disconnect", onUsbDisconnect);
			}
		};
	}, [enabled, refreshNow]);
	return {
		bridgeConnected,
		bridgePlatform,
		usbDevices,
		certificates,
		scanning,
		lastEventMessage,
		refreshNow,
		grantWebUsbAccess: (0, import_react.useCallback)(async () => {
			const dev = await requestUsbTokenBrowserPermission();
			await refreshNow();
			return dev;
		}, [refreshNow])
	};
}
// \0stub:src/components/DownloadReaderButton.tsx
async function downloadLatestReaderAsset() {
	return false;
}
// src/components/StandaloneReaderHome.tsx
var _jsxFileName$7 = "/app/applet/src/components/StandaloneReaderHome.tsx";
function formatBytes(bytes) {
	if (!bytes || bytes < 1024) return `${bytes || 0} B`;
	if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / 1048576).toFixed(2)} MB`;
}
var StandaloneReaderHome = ({ documents, isOnline, onOpenLocalFiles, onTriggerOpenPicker, onOpenRecentDoc, onSwitchToFullStudio }) => {
	const [dragging, setDragging] = (0, import_react.useState)(false);
	const usbTokens = useUsbTokenAutoDetect(true);
	const nativeBridge = getDocFlowNative();
	const isNativeDesktop = Boolean(nativeBridge?.isNativeDesktop);
	const isAirGapped = Boolean(nativeBridge?.policy?.airGapMode || nativeBridge?.policy?.disableWebHandoff);
	const isNativeAndroid = nativeBridge?.platform === "android";
	const isChromeExtension = nativeBridge?.platform === "chrome-extension";
	const offlineDocs = documents.filter((d) => d.cachedOffline).slice(0, 8);
	const hardwareCerts = usbTokens.certificates.filter((c) => c.isHardwareToken);
	const tokenCertCount = hardwareCerts.length;
	const connectedUsbCount = usbTokens.usbDevices.length;
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "flex-1 overflow-y-auto bg-slate-100/80 px-4 sm:px-8 py-6 sm:py-10",
		onDragOver: (e) => {
			e.preventDefault();
			setDragging(true);
		},
		onDragLeave: () => setDragging(false),
		onDrop: (e) => {
			e.preventDefault();
			setDragging(false);
			if (e.dataTransfer.files?.length) onOpenLocalFiles(e.dataTransfer.files);
		},
		children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
			className: "max-w-5xl mx-auto space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: `rounded-2xl border-2 border-dashed bg-white p-7 sm:p-10 text-center transition-all shadow-xs ${dragging ? "border-blue-600 bg-blue-50/70 scale-[1.005]" : "border-slate-300 hover:border-blue-400"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "w-16 h-16 rounded-2xl bg-white ring-1 ring-slate-200 p-1.5 flex items-center justify-center mx-auto shadow-md shadow-blue-600/10 mb-4 overflow-hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
								src: logo_123pdfworld_default,
								alt: "123PDFWORLD",
								className: "w-full h-full object-contain",
								draggable: false
							}, void 0, false, {
								fileName: _jsxFileName$7,
								lineNumber: 90,
								columnNumber: 13
							}, void 0)
						}, void 0, false, {
							fileName: _jsxFileName$7,
							lineNumber: 89,
							columnNumber: 11
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h1", {
							className: "text-xl sm:text-2xl font-bold text-slate-900 tracking-tight",
							children: isChromeExtension ? "123PDFWORLD Chrome Offline PDF Reader" : "123PDFWORLD Offline PDF Reader"
						}, void 0, false, {
							fileName: _jsxFileName$7,
							lineNumber: 97,
							columnNumber: 11
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
							className: "text-sm text-slate-600 max-w-xl mx-auto mt-2",
							children: "Lightweight standalone reader for local PDFs — crisp HiDPI zoom (up to 500%), offline OCR & Read Aloud across English and all 22 Indian languages, highlights, 128-bit password lock, and eSign / certificate signing 100% offline."
						}, void 0, false, {
							fileName: _jsxFileName$7,
							lineNumber: 102,
							columnNumber: 11
						}, void 0),
						(tokenCertCount > 0 || connectedUsbCount > 0) && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "mt-4 inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Usb, { className: "w-4 h-4 text-emerald-600 shrink-0" }, void 0, false, {
								fileName: _jsxFileName$7,
								lineNumber: 108,
								columnNumber: 15
							}, void 0), tokenCertCount > 0 ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
								"USB DSC Token Auto-Detected: ",
								tokenCertCount,
								" ",
								tokenCertCount === 1 ? "digital certificate" : "digital certificates",
								" ready to sign",
								hardwareCerts[0]?.commonName ? ` (${hardwareCerts[0].commonName})` : ""
							] }, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 110,
								columnNumber: 17
							}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
								"USB Hardware Token Detected (",
								usbTokens.usbDevices[0]?.brandLabel || usbTokens.usbDevices[0]?.productName,
								") — open a PDF and click Certificate Sign"
							] }, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 116,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$7,
							lineNumber: 107,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "mt-6 flex flex-wrap items-center justify-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: onTriggerOpenPicker,
								className: "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-4 h-4" }, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 129,
									columnNumber: 15
								}, void 0), isNativeAndroid ? "Open PDF from Phone" : "Open PDF from Computer"]
							}, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 124,
								columnNumber: 13
							}, void 0), !isAirGapped && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: onSwitchToFullStudio,
								className: "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-4 h-4 text-emerald-600" }, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 138,
									columnNumber: 17
								}, void 0), "Open Online 123pdfworld.com Studio"]
							}, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 133,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$7,
							lineNumber: 123,
							columnNumber: 11
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: isNativeAndroid ? "Open any PDF from Files, WhatsApp, Gmail, or Downloads" : isChromeExtension ? "Drop any .pdf file here, press Ctrl+O, or right-click any PDF link in Chrome" : "Drop any .pdf file here or press Ctrl+O" }, void 0, false, {
								fileName: _jsxFileName$7,
								lineNumber: 145,
								columnNumber: 13
							}, void 0), !isOnline && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "inline-flex items-center gap-1 text-amber-700 font-medium",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(WifiOff, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 154,
									columnNumber: 17
								}, void 0), "Offline Mode Active — Reader tools ready"]
							}, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 153,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$7,
							lineNumber: 144,
							columnNumber: 11
						}, void 0),
						!isNativeDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "text-xs font-medium text-slate-500 mr-1",
									children: "Download Offline App:"
								}, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 162,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => void downloadLatestReaderAsset("windows"),
									className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Laptop, { className: "w-3.5 h-3.5 text-blue-600" }, void 0, false, {
											fileName: _jsxFileName$7,
											lineNumber: 168,
											columnNumber: 17
										}, void 0),
										"Windows (.exe)",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-3 h-3 opacity-70" }, void 0, false, {
											fileName: _jsxFileName$7,
											lineNumber: 170,
											columnNumber: 17
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$7,
									lineNumber: 163,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => void downloadLatestReaderAsset("android"),
									className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Smartphone, { className: "w-3.5 h-3.5 text-emerald-600" }, void 0, false, {
											fileName: _jsxFileName$7,
											lineNumber: 177,
											columnNumber: 17
										}, void 0),
										"Android (.apk)",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-3 h-3 opacity-70" }, void 0, false, {
											fileName: _jsxFileName$7,
											lineNumber: 179,
											columnNumber: 17
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$7,
									lineNumber: 172,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => void downloadLatestReaderAsset("appimage"),
									className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Terminal, { className: "w-3.5 h-3.5 text-slate-600" }, void 0, false, {
											fileName: _jsxFileName$7,
											lineNumber: 186,
											columnNumber: 17
										}, void 0),
										"Linux (.AppImage)",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-3 h-3 opacity-70" }, void 0, false, {
											fileName: _jsxFileName$7,
											lineNumber: 188,
											columnNumber: 17
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$7,
									lineNumber: 181,
									columnNumber: 15
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName$7,
							lineNumber: 161,
							columnNumber: 13
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$7,
					lineNumber: 82,
					columnNumber: 9
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5",
					children: [
						{
							icon: Highlighter,
							iconClass: "bg-amber-100 text-amber-700",
							title: "Crisp View, OCR & Read Aloud",
							desc: "HiDPI zoom up to 500%, pinch/wheel zoom, offline OCR & Read Aloud for all 22 Indian languages, tints & highlights."
						},
						{
							icon: Lock,
							iconClass: "bg-rose-100 text-rose-700",
							title: "Lock PDF Offline",
							desc: "128-bit password protection & print/copy/edit restrictions readable in Adobe Reader."
						},
						{
							icon: Award,
							iconClass: "bg-indigo-100 text-indigo-700",
							title: "USB DSC & Certificate Sign",
							desc: "Auto-detect USB tokens (ePass2003, ProxKey, SafeNet, YubiKey), eSign, or .p12/.pfx certificates."
						},
						isAirGapped ? {
							icon: ShieldCheck,
							iconClass: "bg-emerald-100 text-emerald-700",
							title: "Air-Gapped & Local-Only",
							desc: "Zero outbound network pings, zero cloud uploads — hardened for BOSS Linux, NICNET, and offline workstations."
						} : {
							icon: CloudUpload,
							iconClass: "bg-emerald-100 text-emerald-700",
							title: isNativeDesktop ? "Open in Online Studio" : "Upload to Drive",
							desc: isNativeDesktop ? "Launch 123pdfworld.com in your browser anytime for Google Drive sync, OCR, Merge & Office Convert." : "1-click upload to Google Drive and open in 123pdfworld.com for OCR, Edit & Convert."
						}
					].map((card) => {
						const Icon = card.icon;
						return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-2xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: `w-9 h-9 rounded-xl flex items-center justify-center ${card.iconClass}`,
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Icon, { className: "w-4 h-4" }, void 0, false, {
										fileName: _jsxFileName$7,
										lineNumber: 238,
										columnNumber: 19
									}, void 0)
								}, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 237,
									columnNumber: 17
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
									className: "text-sm font-semibold text-slate-900",
									children: card.title
								}, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 240,
									columnNumber: 17
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
									className: "text-xs text-slate-600 leading-relaxed",
									children: card.desc
								}, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 241,
									columnNumber: 17
								}, void 0)
							]
						}, card.title, true, {
							fileName: _jsxFileName$7,
							lineNumber: 233,
							columnNumber: 15
						}, void 0);
					})
				}, void 0, false, {
					fileName: _jsxFileName$7,
					lineNumber: 195,
					columnNumber: 9
				}, void 0),
				offlineDocs.length > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "px-5 py-3.5 border-b border-slate-200 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ShieldCheck, { className: "w-4 h-4 text-blue-600" }, void 0, false, {
								fileName: _jsxFileName$7,
								lineNumber: 252,
								columnNumber: 17
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: "Recent Offline PDFs"
							}, void 0, false, {
								fileName: _jsxFileName$7,
								lineNumber: 253,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$7,
							lineNumber: 251,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "text-xs text-slate-500",
							children: "Stored locally on this device"
						}, void 0, false, {
							fileName: _jsxFileName$7,
							lineNumber: 255,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$7,
						lineNumber: 250,
						columnNumber: 13
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "divide-y divide-slate-100",
						children: offlineDocs.map((doc) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							onClick: () => onOpenRecentDoc(doc),
							className: "w-full px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "w-9 h-11 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0 overflow-hidden",
									children: doc.thumbnailDataUrl ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
										src: doc.thumbnailDataUrl,
										alt: "",
										className: "w-full h-full object-cover"
									}, void 0, false, {
										fileName: _jsxFileName$7,
										lineNumber: 268,
										columnNumber: 25
									}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileText, { className: "w-4 h-4 text-red-600" }, void 0, false, {
										fileName: _jsxFileName$7,
										lineNumber: 274,
										columnNumber: 25
									}, void 0)
								}, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 266,
									columnNumber: 21
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "text-sm font-semibold text-slate-900 truncate",
										children: doc.title
									}, void 0, false, {
										fileName: _jsxFileName$7,
										lineNumber: 278,
										columnNumber: 23
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "text-xs text-slate-500 flex items-center gap-2 mt-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: [
												doc.pageCount,
												" ",
												doc.pageCount === 1 ? "page" : "pages"
											] }, void 0, true, {
												fileName: _jsxFileName$7,
												lineNumber: 282,
												columnNumber: 25
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "·" }, void 0, false, {
												fileName: _jsxFileName$7,
												lineNumber: 283,
												columnNumber: 25
											}, void 0),
											/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: formatBytes(doc.fileSize) }, void 0, false, {
												fileName: _jsxFileName$7,
												lineNumber: 284,
												columnNumber: 25
											}, void 0)
										]
									}, void 0, true, {
										fileName: _jsxFileName$7,
										lineNumber: 281,
										columnNumber: 23
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$7,
									lineNumber: 277,
									columnNumber: 21
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 265,
								columnNumber: 19
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PenTool, { className: "w-3 h-3" }, void 0, false, {
									fileName: _jsxFileName$7,
									lineNumber: 289,
									columnNumber: 21
								}, void 0), "Open"]
							}, void 0, true, {
								fileName: _jsxFileName$7,
								lineNumber: 288,
								columnNumber: 19
							}, void 0)]
						}, doc.id, true, {
							fileName: _jsxFileName$7,
							lineNumber: 259,
							columnNumber: 17
						}, void 0))
					}, void 0, false, {
						fileName: _jsxFileName$7,
						lineNumber: 257,
						columnNumber: 13
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$7,
					lineNumber: 249,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$7,
			lineNumber: 80,
			columnNumber: 7
		}, void 0)
	}, void 0, false, {
		fileName: _jsxFileName$7,
		lineNumber: 65,
		columnNumber: 5
	}, void 0);
};
// src/components/MobileReaderAppMenu.tsx
var _jsxFileName$6 = "/app/applet/src/components/MobileReaderAppMenu.tsx";
var GITHUB_RELEASES_API = "https://api.github.com/repos/sreenu8389-max/DOCFLOW---PDF-READER/releases/latest";
var GITHUB_RELEASES_PAGE = "https://github.com/sreenu8389-max/DOCFLOW---PDF-READER/releases/latest";
var APP_WEBSITE = "https://123pdfworld.com";
var FALLBACK_VERSION = "1.2.5";
function compareSemver(a, b) {
	const pa = a.replace(/^v/i, "").split(/[^0-9]+/).filter(Boolean).map((n) => parseInt(n, 10) || 0);
	const pb = b.replace(/^v/i, "").split(/[^0-9]+/).filter(Boolean).map((n) => parseInt(n, 10) || 0);
	const maxLen = Math.max(pa.length, pb.length, 3);
	for (let i = 0; i < maxLen; i++) {
		const va = pa[i] ?? 0;
		const vb = pb[i] ?? 0;
		if (va > vb) return 1;
		if (va < vb) return -1;
	}
	return 0;
}
var MobileReaderAppMenu = ({ activeDocTitle, activePdfBytes, onOpenLocalFile, onShowToast, variant = "dark" }) => {
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const [showAbout, setShowAbout] = (0, import_react.useState)(false);
	const [showUpdateModal, setShowUpdateModal] = (0, import_react.useState)(false);
	const [shareBusy, setShareBusy] = (0, import_react.useState)(false);
	const [shareModal, setShareModal] = (0, import_react.useState)(null);
	const [localNotice, setLocalNotice] = (0, import_react.useState)("");
	const menuContainerRef = (0, import_react.useRef)(null);
	const native = getDocFlowNative();
	const installedVersion = native?.appVersion || FALLBACK_VERSION;
	const platform = native?.platform || "web";
	const [updateState, setUpdateState] = (0, import_react.useState)({
		status: "idle",
		currentVersion: installedVersion
	});
	const notify = (0, import_react.useCallback)((msg) => {
		if (onShowToast) onShowToast(msg);
		else {
			setLocalNotice(msg);
			window.setTimeout(() => setLocalNotice(""), 3200);
		}
	}, [onShowToast]);
	(0, import_react.useEffect)(() => {
		if (!menuOpen) return;
		const onOutside = (e) => {
			const target = e.target;
			if (menuContainerRef.current && target && !menuContainerRef.current.contains(target)) setMenuOpen(false);
		};
		const onKey = (e) => {
			if (e.key === "Escape") setMenuOpen(false);
		};
		document.addEventListener("mousedown", onOutside);
		document.addEventListener("touchstart", onOutside, { passive: true });
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onOutside);
			document.removeEventListener("touchstart", onOutside);
			document.removeEventListener("keydown", onKey);
		};
	}, [menuOpen]);
	const openExternalLink = (0, import_react.useCallback)((url) => {
		if (native?.openExternal) {
			native.openExternal(url);
			return;
		}
		const a = document.createElement("a");
		a.href = url;
		a.target = "_blank";
		a.rel = "noopener noreferrer";
		a.click();
	}, [native]);
	const handleSharePdf = (0, import_react.useCallback)(async () => {
		setMenuOpen(false);
		if (!activePdfBytes || !activeDocTitle) return;
		const cleanName = activeDocTitle.toLowerCase().endsWith(".pdf") ? activeDocTitle : `${activeDocTitle}.pdf`;
		const shareMsg = `Sharing "${cleanName}" via 123PDFWORLD Reader (${APP_WEBSITE})`;
		setShareBusy(true);
		try {
			if (native?.sharePdf) {
				const res = await native.sharePdf(cleanName, activePdfBytes);
				if (res?.shared) return;
				setShareModal({
					mode: "pdf",
					title: cleanName,
					text: shareMsg,
					url: APP_WEBSITE,
					filePath: res?.filePath,
					fileName: cleanName
				});
				return;
			}
			const copy = new Uint8Array(activePdfBytes.byteLength);
			copy.set(activePdfBytes);
			const file = new File([copy.buffer], cleanName, { type: "application/pdf" });
			const nav = navigator;
			if (typeof nav.share === "function" && (!nav.canShare || nav.canShare({ files: [file] }))) {
				await nav.share({
					title: cleanName,
					text: shareMsg,
					files: [file]
				});
				return;
			}
			setShareModal({
				mode: "pdf",
				title: cleanName,
				text: shareMsg,
				url: APP_WEBSITE,
				fileName: cleanName
			});
		} catch (err) {
			if (err instanceof Error && err.name === "AbortError") return;
			setShareModal({
				mode: "pdf",
				title: cleanName,
				text: shareMsg,
				url: APP_WEBSITE,
				fileName: cleanName
			});
		} finally {
			setShareBusy(false);
		}
	}, [
		activeDocTitle,
		activePdfBytes,
		native
	]);
	const handleShareApp = (0, import_react.useCallback)(async () => {
		setMenuOpen(false);
		const title = "123PDFWORLD PDF Reader";
		const text = "Read, select text, run offline OCR & Read Aloud in English and all 22 Indian languages with 123PDFWORLD Reader (ISO 32000-2 PDF 2.0): https://123pdfworld.com";
		setShareBusy(true);
		try {
			if (native?.shareText) {
				const res = await native.shareText(title, text, APP_WEBSITE);
				if (typeof res === "boolean" ? res : Boolean(res?.shared)) return;
				setShareModal({
					mode: "app",
					title,
					text,
					url: APP_WEBSITE
				});
				return;
			}
			if (typeof navigator.share === "function") {
				await navigator.share({
					title,
					text,
					url: APP_WEBSITE
				});
				return;
			}
			setShareModal({
				mode: "app",
				title,
				text,
				url: APP_WEBSITE
			});
		} catch (err) {
			if (err instanceof Error && err.name === "AbortError") return;
			setShareModal({
				mode: "app",
				title,
				text,
				url: APP_WEBSITE
			});
		} finally {
			setShareBusy(false);
		}
	}, [native]);
	const runUpdateCheck = (0, import_react.useCallback)(async () => {
		setUpdateState({
			status: "checking",
			currentVersion: installedVersion
		});
		if (typeof navigator !== "undefined" && !navigator.onLine) {
			setUpdateState({
				status: "error",
				currentVersion: installedVersion,
				errorMessage: "You are currently offline. Connect to the internet to check for updates."
			});
			return;
		}
		try {
			const resp = await fetch(GITHUB_RELEASES_API, {
				headers: { Accept: "application/vnd.github+json" },
				cache: "no-store"
			});
			if (!resp.ok) throw new Error(`Update server responded with HTTP ${resp.status}`);
			const data = await resp.json();
			const latestVersion = String(data.tag_name || data.name || "").trim().replace(/^v/i, "") || installedVersion;
			const assets = Array.isArray(data.assets) ? data.assets : [];
			let preferredAsset;
			if (platform === "android") preferredAsset = assets.find((a) => /\.apk$/i.test(a.name || ""));
			else if (platform === "win32") preferredAsset = assets.find((a) => /\.exe$/i.test(a.name || ""));
			else if (platform === "linux") preferredAsset = assets.find((a) => /\.AppImage$/i.test(a.name || "")) || assets.find((a) => /\.deb$/i.test(a.name || ""));
			else preferredAsset = assets.find((a) => /\.apk$/i.test(a.name || ""));
			const isNewer = compareSemver(latestVersion, installedVersion) > 0;
			setUpdateState({
				status: isNewer ? "update-available" : "up-to-date",
				currentVersion: installedVersion,
				latestVersion,
				releaseNotes: (data.body || "").trim().slice(0, 600),
				downloadUrl: preferredAsset?.browser_download_url || data.html_url || GITHUB_RELEASES_PAGE,
				downloadLabel: preferredAsset?.name ? `Download ${preferredAsset.name}` : "Open Release Download"
			});
		} catch {
			setUpdateState({
				status: "error",
				currentVersion: installedVersion,
				errorMessage: "Could not reach the update server right now. You can also check the GitHub Releases page directly.",
				downloadUrl: GITHUB_RELEASES_PAGE
			});
		}
	}, [installedVersion, platform]);
	const handleOpenCheckUpdate = () => {
		setMenuOpen(false);
		setShowUpdateModal(true);
		runUpdateCheck();
	};
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		ref: menuContainerRef,
		className: "relative inline-flex items-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
				type: "button",
				onClick: () => setMenuOpen((v) => !v),
				disabled: shareBusy,
				title: "App menu (Share, Check for Update, About)",
				"aria-label": "App menu",
				"aria-expanded": menuOpen,
				className: variant === "dark" ? "p-1.5 rounded-md bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700/80 transition-colors" : "p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors",
				children: shareBusy ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-4 h-4 animate-spin" }, void 0, false, {
					fileName: _jsxFileName$6,
					lineNumber: 325,
					columnNumber: 11
				}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(EllipsisVertical, { className: "w-4 h-4" }, void 0, false, {
					fileName: _jsxFileName$6,
					lineNumber: 327,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$6,
				lineNumber: 315,
				columnNumber: 7
			}, void 0),
			menuOpen && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				role: "menu",
				className: "absolute right-0 top-full mt-1.5 w-56 rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 py-1.5 z-50 origin-top-right",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "px-3 py-2 border-b border-slate-100 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
							src: logo_123pdfworld_default,
							alt: "123PDFWORLD",
							className: "w-6 h-6 rounded-md object-contain bg-white ring-1 ring-slate-200 p-0.5 shrink-0",
							draggable: false
						}, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 338,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "text-xs font-bold text-slate-900 truncate",
								children: "123PDFWORLD Reader"
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 345,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "text-[10px] text-slate-500 font-mono",
								children: [
									"v",
									installedVersion,
									" · PDF 2.0"
								]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 346,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 344,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 337,
						columnNumber: 11
					}, void 0),
					onOpenLocalFile && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => {
							setMenuOpen(false);
							onOpenLocalFile();
						},
						className: "w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-4 h-4 text-blue-600 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 362,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Open PDF File" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 363,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 353,
						columnNumber: 13
					}, void 0),
					activePdfBytes && activeDocTitle && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => void handleSharePdf(),
						className: "w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Share2, { className: "w-4 h-4 text-emerald-600 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 374,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Share Current PDF" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 375,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 368,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => void handleShareApp(),
						className: "w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Share2, { className: "w-4 h-4 text-indigo-600 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 385,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Share App" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 386,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 379,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { className: "my-1 border-t border-slate-100" }, void 0, false, {
						fileName: _jsxFileName$6,
						lineNumber: 389,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: handleOpenCheckUpdate,
						className: "w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(RefreshCw, { className: "w-4 h-4 text-amber-600 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 397,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Check for Update" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 398,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 391,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						role: "menuitem",
						onClick: () => {
							setMenuOpen(false);
							setShowAbout(true);
						},
						className: "w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Info, { className: "w-4 h-4 text-slate-600 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 410,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "About" }, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 411,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 401,
						columnNumber: 11
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$6,
				lineNumber: 333,
				columnNumber: 9
			}, void 0),
			localNotice && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg",
				children: localNotice
			}, void 0, false, {
				fileName: _jsxFileName$6,
				lineNumber: 418,
				columnNumber: 9
			}, void 0),
			showAbout && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4",
				onClick: () => setShowAbout(false),
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					onClick: (e) => e.stopPropagation(),
					className: "bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-slate-800",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "px-5 py-4 bg-slate-950 text-white flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
									src: logo_123pdfworld_default,
									alt: "123PDFWORLD",
									className: "w-9 h-9 rounded-xl bg-white p-1 object-contain shrink-0",
									draggable: false
								}, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 435,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
									className: "text-sm font-bold leading-tight",
									children: "123PDFWORLD Reader"
								}, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 442,
									columnNumber: 19
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
									className: "text-[11px] text-slate-300 font-mono",
									children: [
										"Version ",
										installedVersion,
										" (",
										platform === "android" ? "Android" : platform,
										")"
									]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 443,
									columnNumber: 19
								}, void 0)] }, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 441,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 434,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setShowAbout(false),
								className: "p-1 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white",
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 453,
									columnNumber: 17
								}, void 0)
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 448,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 433,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "p-5 space-y-3.5 text-xs leading-relaxed",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
									className: "text-slate-600",
									children: "Fast, privacy-first offline PDF Reader with HiDPI zoom up to 500%, native text selection, clickable links, offline OCR & Read Aloud in English and all 22 scheduled Indian languages, highlights, eSign, and password lock."
								}, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 458,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ShieldCheck, { className: "w-4 h-4 text-blue-600 shrink-0 mt-0.5" }, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 465,
										columnNumber: 17
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "text-[11px] text-blue-950",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "font-semibold",
											children: "ISO 32000-2 (PDF 2.0) Compliant"
										}, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 467,
											columnNumber: 19
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "text-blue-800/90 mt-0.5",
											children: "Creates & exports standards-compliant PDF 2.0 files with XMP metadata and compressed object streams."
										}, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 468,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 466,
										columnNumber: 17
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 464,
									columnNumber: 15
								}, void 0),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "space-y-1.5 pt-1 border-t border-slate-100 text-[11px]",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
												className: "text-slate-500",
												children: "Website"
											}, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 477,
												columnNumber: 19
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => openExternalLink(APP_WEBSITE),
												className: "font-semibold text-blue-600 hover:underline inline-flex items-center gap-1",
												children: ["123pdfworld.com", /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3 h-3" }, void 0, false, {
													fileName: _jsxFileName$6,
													lineNumber: 484,
													columnNumber: 21
												}, void 0)]
											}, void 0, true, {
												fileName: _jsxFileName$6,
												lineNumber: 478,
												columnNumber: 19
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$6,
											lineNumber: 476,
											columnNumber: 17
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
												className: "text-slate-500",
												children: "Privacy Policy"
											}, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 488,
												columnNumber: 19
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
												type: "button",
												onClick: () => openExternalLink(`${APP_WEBSITE}/privacy-policy.html`),
												className: "font-semibold text-blue-600 hover:underline inline-flex items-center gap-1",
												children: ["View Policy", /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3 h-3" }, void 0, false, {
													fileName: _jsxFileName$6,
													lineNumber: 495,
													columnNumber: 21
												}, void 0)]
											}, void 0, true, {
												fileName: _jsxFileName$6,
												lineNumber: 489,
												columnNumber: 19
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$6,
											lineNumber: 487,
											columnNumber: 17
										}, void 0),
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
												className: "text-slate-500",
												children: "Support"
											}, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 499,
												columnNumber: 19
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
												href: "mailto:ceo@123pdfworld.com",
												className: "font-medium text-slate-800 hover:text-blue-600",
												children: "ceo@123pdfworld.com"
											}, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 500,
												columnNumber: 19
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$6,
											lineNumber: 498,
											columnNumber: 17
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 475,
									columnNumber: 15
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 457,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => {
									setShowAbout(false);
									handleShareApp();
								},
								className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Share2, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 519,
									columnNumber: 17
								}, void 0), "Share App"]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 511,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setShowAbout(false),
								className: "px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
								children: "Close"
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 522,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 510,
							columnNumber: 13
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$6,
					lineNumber: 429,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$6,
				lineNumber: 425,
				columnNumber: 9
			}, void 0),
			showUpdateModal && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4",
				onClick: () => setShowUpdateModal(false),
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					onClick: (e) => e.stopPropagation(),
					className: "bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-slate-800",
					children: [
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "px-5 py-3.5 border-b border-slate-200 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(RefreshCw, { className: "w-4 h-4 text-blue-600" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 546,
									columnNumber: 17
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
									className: "text-sm font-bold text-slate-900",
									children: "Check for Updates"
								}, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 547,
									columnNumber: 17
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 545,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setShowUpdateModal(false),
								className: "p-1 rounded-lg text-slate-500 hover:bg-slate-100",
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 554,
									columnNumber: 17
								}, void 0)
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 549,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 544,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "p-5 space-y-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Installed version" }, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 560,
										columnNumber: 17
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "font-mono font-semibold text-slate-900",
										children: ["v", updateState.currentVersion]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 561,
										columnNumber: 17
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 559,
									columnNumber: 15
								}, void 0),
								updateState.status === "checking" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "py-5 flex flex-col items-center justify-center gap-2 text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-6 h-6 text-blue-600 animate-spin" }, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 568,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Checking latest release..." }, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 569,
										columnNumber: 19
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 567,
									columnNumber: 17
								}, void 0),
								updateState.status === "up-to-date" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-900",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CircleCheck, { className: "w-4 h-4 text-emerald-600 shrink-0 mt-0.5" }, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 575,
										columnNumber: 19
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "font-semibold",
										children: "You are up to date"
									}, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 577,
										columnNumber: 21
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
										className: "text-[11px] text-emerald-800 mt-0.5",
										children: [
											"123PDFWORLD Reader v",
											updateState.currentVersion,
											" is the latest release",
											updateState.latestVersion ? ` (latest: v${updateState.latestVersion})` : "",
											"."
										]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 578,
										columnNumber: 21
									}, void 0)] }, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 576,
										columnNumber: 19
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 574,
									columnNumber: 17
								}, void 0),
								updateState.status === "update-available" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-950",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
												className: "font-semibold",
												children: ["New version available: v", updateState.latestVersion]
											}, void 0, true, {
												fileName: _jsxFileName$6,
												lineNumber: 589,
												columnNumber: 21
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
												className: "text-[11px] text-blue-800 mt-0.5",
												children: "Download and install the latest package to get the newest features and fixes."
											}, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 592,
												columnNumber: 21
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$6,
											lineNumber: 588,
											columnNumber: 19
										}, void 0),
										updateState.releaseNotes && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "max-h-28 overflow-y-auto p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 whitespace-pre-wrap",
											children: updateState.releaseNotes
										}, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 597,
											columnNumber: 21
										}, void 0),
										updateState.downloadUrl && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
											type: "button",
											onClick: () => openExternalLink(updateState.downloadUrl),
											className: "w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Download, { className: "w-4 h-4" }, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 607,
												columnNumber: 23
											}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: updateState.downloadLabel || "Download Update" }, void 0, false, {
												fileName: _jsxFileName$6,
												lineNumber: 608,
												columnNumber: 23
											}, void 0)]
										}, void 0, true, {
											fileName: _jsxFileName$6,
											lineNumber: 602,
											columnNumber: 21
										}, void 0)
									]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 587,
									columnNumber: 17
								}, void 0),
								updateState.status === "error" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "space-y-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px]",
										children: updateState.errorMessage
									}, void 0, false, {
										fileName: _jsxFileName$6,
										lineNumber: 616,
										columnNumber: 19
									}, void 0), updateState.downloadUrl && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => openExternalLink(updateState.downloadUrl),
										className: "w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3.5 h-3.5" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 625,
											columnNumber: 23
										}, void 0), "View Releases Page"]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 620,
										columnNumber: 21
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$6,
									lineNumber: 615,
									columnNumber: 17
								}, void 0)
							]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 558,
							columnNumber: 13
						}, void 0),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => void runUpdateCheck(),
								disabled: updateState.status === "checking",
								className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(RefreshCw, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 640,
									columnNumber: 17
								}, void 0), "Retry"]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 634,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setShowUpdateModal(false),
								className: "px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
								children: "Close"
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 643,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 633,
							columnNumber: 13
						}, void 0)
					]
				}, void 0, true, {
					fileName: _jsxFileName$6,
					lineNumber: 540,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$6,
				lineNumber: 536,
				columnNumber: 9
			}, void 0),
			shareModal && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4",
				onClick: () => setShareModal(null),
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					onClick: (e) => e.stopPropagation(),
					className: "bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-slate-800",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "px-5 py-3.5 border-b border-slate-200 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex items-center gap-2 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Share2, { className: "w-4 h-4 text-emerald-600 shrink-0" }, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 666,
								columnNumber: 17
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
								className: "text-sm font-bold text-slate-900 truncate",
								children: shareModal.mode === "pdf" ? "Share Current PDF" : "Share 123PDFWORLD Reader"
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 667,
								columnNumber: 17
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$6,
							lineNumber: 665,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							onClick: () => setShareModal(null),
							className: "p-1 rounded-lg text-slate-500 hover:bg-slate-100",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 676,
								columnNumber: 17
							}, void 0)
						}, void 0, false, {
							fileName: _jsxFileName$6,
							lineNumber: 671,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 664,
						columnNumber: 13
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "p-4 space-y-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
								className: "text-[11px] text-slate-500 truncate",
								children: shareModal.title
							}, void 0, false, {
								fileName: _jsxFileName$6,
								lineNumber: 681,
								columnNumber: 15
							}, void 0),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => {
											const waUrl = `https://wa.me/?text=${encodeURIComponent(shareModal.text)}`;
											openExternalLink(waUrl);
											setShareModal(null);
										},
										className: "flex items-center gap-2 px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(MessageCircle, { className: "w-4 h-4 text-emerald-600 shrink-0" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 693,
											columnNumber: 19
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "WhatsApp" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 694,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 684,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => {
											const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(shareModal.title)}&body=${encodeURIComponent(shareModal.text)}`;
											openExternalLink(gmailUrl);
											setShareModal(null);
										},
										className: "flex items-center gap-2 px-3 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-semibold transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Mail, { className: "w-4 h-4 text-rose-600 shrink-0" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 706,
											columnNumber: 19
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Gmail" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 707,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 697,
										columnNumber: 17
									}, void 0),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => {
											const mailtoUrl = `mailto:?subject=${encodeURIComponent(shareModal.title)}&body=${encodeURIComponent(shareModal.text)}`;
											openExternalLink(mailtoUrl);
											setShareModal(null);
										},
										className: "flex items-center gap-2 px-3 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Mail, { className: "w-4 h-4 text-blue-600 shrink-0" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 719,
											columnNumber: 19
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Email App" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 720,
											columnNumber: 19
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 710,
										columnNumber: 17
									}, void 0),
									shareModal.mode === "pdf" && native?.sendBluetooth && platform === "win32" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: () => {
											native.sendBluetooth?.({
												filePath: shareModal.filePath,
												fileName: shareModal.fileName,
												bytes: activePdfBytes || void 0
											});
											setShareModal(null);
										},
										className: "flex items-center gap-2 px-3 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-semibold transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Bluetooth, { className: "w-4 h-4 text-indigo-600 shrink-0" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 736,
											columnNumber: 21
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Bluetooth" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 737,
											columnNumber: 21
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 724,
										columnNumber: 19
									}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
										type: "button",
										onClick: async () => {
											try {
												await navigator.clipboard.writeText(shareModal.text);
												notify("Copied to clipboard");
											} catch {
												notify("Unable to copy");
											}
											setShareModal(null);
										},
										className: "flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Copy, { className: "w-4 h-4 text-slate-600 shrink-0" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 753,
											columnNumber: 21
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Copy Link" }, void 0, false, {
											fileName: _jsxFileName$6,
											lineNumber: 754,
											columnNumber: 21
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$6,
										lineNumber: 740,
										columnNumber: 19
									}, void 0)
								]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 683,
								columnNumber: 15
							}, void 0),
							shareModal.mode === "pdf" && native?.revealInFolder && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: async () => {
									if ((await native.revealInFolder?.({
										filePath: shareModal.filePath,
										fileName: shareModal.fileName,
										bytes: activePdfBytes || void 0
									}))?.ok) notify("Opened PDF in File Explorer — right-click Share or drag to attach");
									setShareModal(null);
								},
								className: "w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-4 h-4 text-blue-600 shrink-0" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 775,
									columnNumber: 19
								}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Show PDF in Folder (Attach / Drag to Any App)" }, void 0, false, {
									fileName: _jsxFileName$6,
									lineNumber: 776,
									columnNumber: 19
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$6,
								lineNumber: 760,
								columnNumber: 17
							}, void 0)
						]
					}, void 0, true, {
						fileName: _jsxFileName$6,
						lineNumber: 680,
						columnNumber: 13
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$6,
					lineNumber: 660,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$6,
				lineNumber: 656,
				columnNumber: 9
			}, void 0)
		]
	}, void 0, true, {
		fileName: _jsxFileName$6,
		lineNumber: 314,
		columnNumber: 5
	}, void 0);
};
// src/hooks/usePageSeo.ts
var CANONICAL_ORIGIN = SITE_ORIGIN;
var SECTION_SEO = {
	library: {
		path: "/",
		title: "123PDFWORLD – Free Online A-to-Z PDF Editor, Converter & Merger",
		description: "Manage all your PDF tasks in one place with 123PDFWORLD. Merge, split, compress, convert, edit, sign, and protect PDF files online for free—fast, secure, and no installation required."
	},
	viewer: {
		path: "/editor",
		title: "Free Online PDF Viewer, Editor & Signer | 123PDFWORLD",
		description: "Open, read, edit text in-place, highlight, whiteout, draw, add stamps, and sign PDF documents directly in your browser with offline support."
	},
	scanner: {
		path: "/scanner",
		title: "Live Camera & Photo-to-PDF Scanner | 123PDFWORLD",
		description: "Scan paper documents into multi-page A4 PDFs using your laptop webcam or phone camera with 4-corner perspective flattening and Flat Paper filters."
	},
	organizer: {
		path: "/organize",
		title: "Merge, Split, Rotate & Compress PDFs Free | 123PDFWORLD",
		description: "Combine multiple PDFs, split page ranges, drag to reorder or rotate pages, and compress large PDF files locally in your browser with zero uploads."
	},
	tools: {
		path: "/tools",
		title: "All-in-One PDF Tools: Forms, Watermark, Crop, PDF/A, Batch & Office to PDF | 123PDFWORLD",
		description: "Create fillable PDF forms, add page numbers, watermarks, crop, unlock, repair, archive to PDF/A-2b, convert Office to PDF, compare, print-ready, batch process, and redact — 100% offline."
	},
	"ai-studio": {
		path: "/convert",
		title: "Offline PDF OCR, Office & High-Res Image Converter | 123PDFWORLD",
		description: "Run local browser OCR on scanned PDFs and export editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and high-resolution JPG, PNG, WebP, or SVG images free without uploading files."
	},
	downloads: {
		path: "/downloads",
		title: "Downloads — Offline PDF Readers & Android Mobile App | 123PDFWORLD",
		description: "Download the free 100% offline 123PDFWORLD PDF Reader for Windows, Linux, and Android mobile devices with built-in OCR, voice read aloud, and digital signature support."
	}
};
var LEGAL_SEO = {
	"privacy-policy": {
		path: "/privacy",
		title: "Privacy Policy | 123PDFWORLD",
		description: "Read how 123PDFWORLD keeps your PDF files private on your device, handles optional Google Drive™ sync, and discloses Google AdSense usage."
	},
	"terms-and-conditions": {
		path: "/terms",
		title: "Terms & Conditions | 123PDFWORLD",
		description: "Review the Terms and Conditions for using 123PDFWORLD, including offline local PDF processing, optional Google Drive™ integration, and acceptable use."
	},
	support: {
		path: "/support",
		title: "Support & Help Center | 123PDFWORLD",
		description: "Official customer support, Google Drive™ integration guide, troubleshooting FAQs, and email support for 123PDFWORLD by VIKSHIT BHARAT TECHNOLOGIES."
	},
	about: {
		path: "/about",
		title: "About VIKSHIT BHARAT TECHNOLOGIES | 123PDFWORLD",
		description: "Learn about VIKSHIT BHARAT TECHNOLOGIES, the independent software publisher behind 123PDFWORLD PDF Studio and offline PDF reader tools."
	}
};
function sectionToPath(section) {
	return SECTION_SEO[section].path;
}
function parseSectionRoute(pathname) {
	const feature = findFeaturePageByPath(pathname);
	if (feature) return feature.section;
	const normalized = pathname.replace(/\/+$/, "").toLowerCase();
	if (normalized === "/editor" || normalized === "/viewer") return "viewer";
	if (normalized === "/scanner" || normalized === "/scan") return "scanner";
	if (normalized === "/organize" || normalized === "/organizer") return "organizer";
	if (normalized === "/tools" || normalized === "/pdf-tools" || normalized.startsWith("/tools/")) return "tools";
	if (normalized === "/convert" || normalized === "/ocr") return "ai-studio";
	if (normalized === "/downloads" || normalized === "/download") return "downloads";
	return "library";
}
function upsertMeta(selector, attrName, key, content) {
	let el = document.querySelector(selector);
	if (!el) {
		el = document.createElement("meta");
		el.setAttribute(attrName, key);
		document.head.appendChild(el);
	}
	el.setAttribute("content", content);
}
function upsertCanonical(href) {
	let link = document.querySelector("link[rel=\"canonical\"]");
	if (!link) {
		link = document.createElement("link");
		link.setAttribute("rel", "canonical");
		document.head.appendChild(link);
	}
	link.setAttribute("href", href);
}
function upsertFeatureJsonLd(feature) {
	const existing = document.getElementById("docflow-dynamic-feature-jsonld");
	if (!feature) {
		if (existing) existing.remove();
		return;
	}
	const canonicalUrl = `${CANONICAL_ORIGIN}${feature.path}`;
	const jsonLd = {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebApplication",
				"@id": `${canonicalUrl}#app`,
				name: `${feature.name} — 123PDFWORLD`,
				url: canonicalUrl,
				applicationCategory: "BusinessApplication",
				operatingSystem: "All",
				description: feature.description,
				offers: {
					"@type": "Offer",
					price: "0",
					priceCurrency: "USD"
				}
			},
			{
				"@type": "WebPage",
				"@id": `${canonicalUrl}#webpage`,
				url: canonicalUrl,
				name: feature.title,
				description: feature.description,
				isPartOf: { "@id": `${CANONICAL_ORIGIN}/#website` },
				breadcrumb: { "@id": `${canonicalUrl}#breadcrumb` }
			},
			{
				"@type": "BreadcrumbList",
				"@id": `${canonicalUrl}#breadcrumb`,
				itemListElement: [
					{
						"@type": "ListItem",
						position: 1,
						name: "Home",
						item: `${CANONICAL_ORIGIN}/`
					},
					{
						"@type": "ListItem",
						position: 2,
						name: "PDF Tools",
						item: `${CANONICAL_ORIGIN}/tools`
					},
					{
						"@type": "ListItem",
						position: 3,
						name: feature.name,
						item: canonicalUrl
					}
				]
			},
			{
				"@type": "FAQPage",
				"@id": `${canonicalUrl}#faq`,
				mainEntity: feature.faqs.map((faq) => ({
					"@type": "Question",
					name: faq.question,
					acceptedAnswer: {
						"@type": "Answer",
						text: faq.answer
					}
				}))
			}
		]
	};
	let script = existing;
	if (!script) {
		script = document.createElement("script");
		script.id = "docflow-dynamic-feature-jsonld";
		script.type = "application/ld+json";
		document.head.appendChild(script);
	}
	script.textContent = JSON.stringify(jsonLd);
}
function usePageSeo(section, legalPage, readerMode = false, readerDocTitle, activeFeaturePage) {
	(0, import_react.useEffect)(() => {
		if (typeof document === "undefined") return;
		if (readerMode && !legalPage) {
			document.title = readerDocTitle ? `${readerDocTitle}.pdf — 123PDFWORLD Reader` : "123PDFWORLD Reader";
			upsertFeatureJsonLd(null);
			return;
		}
		const meta = legalPage ? LEGAL_SEO[legalPage] : activeFeaturePage ? {
			path: activeFeaturePage.path,
			title: activeFeaturePage.title,
			description: activeFeaturePage.description
		} : SECTION_SEO[section];
		const canonicalUrl = `${CANONICAL_ORIGIN}${meta.path}`;
		document.title = meta.title;
		upsertMeta("meta[name=\"description\"]", "name", "description", meta.description);
		upsertMeta("meta[property=\"og:title\"]", "property", "og:title", meta.title);
		upsertMeta("meta[property=\"og:description\"]", "property", "og:description", meta.description);
		upsertMeta("meta[property=\"og:url\"]", "property", "og:url", canonicalUrl);
		upsertMeta("meta[name=\"twitter:title\"]", "name", "twitter:title", meta.title);
		upsertMeta("meta[name=\"twitter:description\"]", "name", "twitter:description", meta.description);
		upsertCanonical(canonicalUrl);
		upsertFeatureJsonLd(legalPage ? null : activeFeaturePage || null);
		meta.path, meta.title;
		meta.path;
	}, [
		section,
		legalPage,
		readerMode,
		readerDocTitle,
		activeFeaturePage
	]);
}
// src/lib/theme.ts
var THEME_STORAGE_KEY = "docflow-theme-preference";
var listeners$2 = /* @__PURE__ */ new Set();
function readStoredPreference() {
	if (typeof window === "undefined") return "light";
	try {
		const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
		if (raw === "light" || raw === "dark" || raw === "system") return raw;
	} catch {}
	return "light";
}
function getSystemTheme() {
	if (typeof window === "undefined" || !window.matchMedia) return "light";
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function resolveTheme(pref) {
	return pref === "system" ? getSystemTheme() : pref;
}
var currentPreference = readStoredPreference();
var currentResolved = resolveTheme(currentPreference);
function syncDocumentTheme(resolved) {
	if (typeof document === "undefined") return;
	const root = document.documentElement;
	if (resolved === "dark") {
		root.classList.add("dark");
		root.style.colorScheme = "dark";
	} else {
		root.classList.remove("dark");
		root.style.colorScheme = "light";
	}
	const themeMeta = document.querySelector("meta[name=\"theme-color\"]");
	if (themeMeta) themeMeta.content = resolved === "dark" ? "#0b1120" : "#f8fafc";
}
function initTheme() {
	currentPreference = readStoredPreference();
	currentResolved = resolveTheme(currentPreference);
	syncDocumentTheme(currentResolved);
}
function setThemePreference(next) {
	currentPreference = next;
	currentResolved = resolveTheme(next);
	try {
		window.localStorage.setItem(THEME_STORAGE_KEY, next);
	} catch {}
	syncDocumentTheme(currentResolved);
	listeners$2.forEach((fn) => fn());
}
var mediaListenerAttached = false;
function ensureSystemMediaListener() {
	if (mediaListenerAttached || typeof window === "undefined" || !window.matchMedia) return;
	mediaListenerAttached = true;
	const mq = window.matchMedia("(prefers-color-scheme: dark)");
	const onChange = () => {
		if (currentPreference === "system") {
			currentResolved = getSystemTheme();
			syncDocumentTheme(currentResolved);
			listeners$2.forEach((fn) => fn());
		}
	};
	if (mq.addEventListener) mq.addEventListener("change", onChange);
	else if (mq.addListener) mq.addListener(onChange);
}
function useTheme() {
	const [state, setState] = (0, import_react.useState)(() => ({
		preference: currentPreference,
		resolvedTheme: currentResolved
	}));
	(0, import_react.useEffect)(() => {
		ensureSystemMediaListener();
		syncDocumentTheme(currentResolved);
		const update = () => {
			setState({
				preference: currentPreference,
				resolvedTheme: currentResolved
			});
		};
		listeners$2.add(update);
		update();
		return () => {
			listeners$2.delete(update);
		};
	}, []);
	const setTheme = (0, import_react.useCallback)((next) => {
		setThemePreference(next);
	}, []);
	return {
		preference: state.preference,
		resolvedTheme: state.resolvedTheme,
		isDark: state.resolvedTheme === "dark",
		setTheme
	};
}
// src/components/PortalPopover.tsx
var import_react_dom = require_react_dom();
var _jsxFileName$5 = "/app/applet/src/components/PortalPopover.tsx";
/**
* Renders dropdown menus and popovers into document.body using fixed viewport
* coordinates so parent containers with overflow-x-auto, overflow-hidden, or
* backdrop-blur can never clip or trap them.
*/
var PortalPopover = ({ open, anchorRef, onClose, role = "menu", ariaLabel, align = "end", offsetY = 8, className = "", noTranslate = false, children }) => {
	const panelRef = (0, import_react.useRef)(null);
	const [coords, setCoords] = (0, import_react.useState)(null);
	(0, import_react.useLayoutEffect)(() => {
		if (!open || typeof window === "undefined") {
			setCoords(null);
			return;
		}
		const updatePosition = () => {
			const anchor = anchorRef.current;
			if (!anchor) return;
			const rect = anchor.getBoundingClientRect();
			const panelEl = panelRef.current;
			const panelWidth = panelEl?.offsetWidth || 260;
			const panelHeight = panelEl?.offsetHeight || 280;
			const viewportW = window.innerWidth;
			const viewportH = window.innerHeight;
			const margin = 10;
			const isRtl = document.documentElement.dir === "rtl";
			let left = align === "end" !== isRtl ? rect.right - panelWidth : rect.left;
			if (left + panelWidth > viewportW - margin) left = Math.max(margin, viewportW - panelWidth - margin);
			if (left < margin) left = margin;
			const spaceBelow = viewportH - rect.bottom - offsetY - margin;
			const spaceAbove = rect.top - offsetY - margin;
			let top = rect.bottom + offsetY;
			let maxHeight = Math.max(180, spaceBelow);
			if (spaceBelow < Math.min(panelHeight, 220) && spaceAbove > spaceBelow) {
				maxHeight = Math.max(180, spaceAbove);
				top = Math.max(margin, rect.top - offsetY - Math.min(panelHeight, maxHeight));
			}
			setCoords({
				top: Math.round(top),
				left: Math.round(left),
				maxHeight: Math.round(maxHeight)
			});
		};
		updatePosition();
		const rafId = window.requestAnimationFrame(updatePosition);
		window.addEventListener("resize", updatePosition, { passive: true });
		window.addEventListener("scroll", updatePosition, {
			capture: true,
			passive: true
		});
		return () => {
			window.cancelAnimationFrame(rafId);
			window.removeEventListener("resize", updatePosition);
			window.removeEventListener("scroll", updatePosition, true);
		};
	}, [
		open,
		anchorRef,
		align,
		offsetY
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const handlePointerDown = (e) => {
			const target = e.target;
			if (!target) return;
			if (anchorRef.current?.contains(target)) return;
			if (panelRef.current?.contains(target)) return;
			onClose();
		};
		const handleKeyDown = (e) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				onClose();
			}
		};
		document.addEventListener("mousedown", handlePointerDown, true);
		document.addEventListener("touchstart", handlePointerDown, true);
		document.addEventListener("keydown", handleKeyDown, true);
		return () => {
			document.removeEventListener("mousedown", handlePointerDown, true);
			document.removeEventListener("touchstart", handlePointerDown, true);
			document.removeEventListener("keydown", handleKeyDown, true);
		};
	}, [
		open,
		anchorRef,
		onClose
	]);
	if (!open || typeof document === "undefined") return null;
	return (0, import_react_dom.createPortal)(/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		ref: panelRef,
		role,
		"aria-label": ariaLabel,
		"data-no-translate": noTranslate ? "true" : void 0,
		style: {
			position: "fixed",
			top: coords ? `${coords.top}px` : "-9999px",
			left: coords ? `${coords.left}px` : "-9999px",
			maxHeight: coords ? `${coords.maxHeight}px` : void 0,
			zIndex: 9999
		},
		className,
		children
	}, void 0, false, {
		fileName: _jsxFileName$5,
		lineNumber: 135,
		columnNumber: 5
	}, void 0), document.body);
};
// src/components/ThemeSelector.tsx
var _jsxFileName$4 = "/app/applet/src/components/ThemeSelector.tsx";
var THEME_OPTIONS = [
	{
		id: "light",
		label: "Light",
		description: "Bright crisp daylight workspace",
		iconName: "sun"
	},
	{
		id: "dark",
		label: "Dark",
		description: "Deep navy blueprint theme",
		iconName: "moon"
	},
	{
		id: "system",
		label: "System Default",
		description: "Match your device appearance",
		iconName: "monitor"
	}
];
var ThemeSelector = ({ compact = false }) => {
	const { preference, resolvedTheme, setTheme } = useTheme();
	const [open, setOpen] = (0, import_react.useState)(false);
	const buttonRef = (0, import_react.useRef)(null);
	const handleClose = (0, import_react.useCallback)(() => setOpen(false), []);
	const activeIconName = preference === "system" ? "monitor" : resolvedTheme === "dark" ? "moon" : "sun";
	const activeLabel = preference === "light" ? "Light" : preference === "dark" ? "Dark" : "System";
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "relative shrink-0",
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
			ref: buttonRef,
			type: "button",
			onClick: () => setOpen((v) => !v),
			"aria-haspopup": "menu",
			"aria-expanded": open,
			"aria-label": `Theme: ${activeLabel}. Change appearance`,
			title: `Theme: ${activeLabel} (Light, Dark, System Default)`,
			className: `inline-flex items-center gap-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${compact ? "px-2 py-1.5" : "px-2.5 py-1.5"} bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09] dark:hover:border-blue-400/50`,
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
					name: activeIconName,
					size: "sm",
					animate: false
				}, void 0, false, {
					fileName: _jsxFileName$4,
					lineNumber: 62,
					columnNumber: 9
				}, void 0),
				!compact && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
					className: "hidden xl:inline",
					children: activeLabel
				}, void 0, false, {
					fileName: _jsxFileName$4,
					lineNumber: 63,
					columnNumber: 22
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ChevronDown, { className: `w-3 h-3 opacity-70 transition-transform ${open ? "rotate-180" : ""}` }, void 0, false, {
					fileName: _jsxFileName$4,
					lineNumber: 64,
					columnNumber: 9
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$4,
			lineNumber: 50,
			columnNumber: 7
		}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PortalPopover, {
			open,
			anchorRef: buttonRef,
			onClose: handleClose,
			role: "menu",
			ariaLabel: "Theme selection",
			className: "w-60 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl p-1.5 overflow-y-auto",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "px-2.5 py-1.5 border-b border-slate-100 dark:border-white/[0.08] mb-1",
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
					className: "font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400",
					children: "Appearance"
				}, void 0, false, {
					fileName: _jsxFileName$4,
					lineNumber: 78,
					columnNumber: 11
				}, void 0)
			}, void 0, false, {
				fileName: _jsxFileName$4,
				lineNumber: 77,
				columnNumber: 9
			}, void 0), THEME_OPTIONS.map((opt) => {
				const selected = preference === opt.id;
				return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
					type: "button",
					"data-no-3d": true,
					role: "menuitemradio",
					"aria-checked": selected,
					onClick: () => {
						setTheme(opt.id);
						setOpen(false);
					},
					className: `w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${selected ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"}`,
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
							name: opt.iconName,
							size: "sm",
							animate: false
						}, void 0, false, {
							fileName: _jsxFileName$4,
							lineNumber: 102,
							columnNumber: 17
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "block text-xs font-semibold truncate",
								children: opt.label
							}, void 0, false, {
								fileName: _jsxFileName$4,
								lineNumber: 104,
								columnNumber: 19
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "block text-[10px] text-slate-500 dark:text-slate-400 truncate",
								children: opt.description
							}, void 0, false, {
								fileName: _jsxFileName$4,
								lineNumber: 105,
								columnNumber: 19
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$4,
							lineNumber: 103,
							columnNumber: 17
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$4,
						lineNumber: 101,
						columnNumber: 15
					}, void 0), selected && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Check, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
						fileName: _jsxFileName$4,
						lineNumber: 110,
						columnNumber: 28
					}, void 0)]
				}, opt.id, true, {
					fileName: _jsxFileName$4,
					lineNumber: 85,
					columnNumber: 13
				}, void 0);
			})]
		}, void 0, true, {
			fileName: _jsxFileName$4,
			lineNumber: 69,
			columnNumber: 7
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName$4,
		lineNumber: 49,
		columnNumber: 5
	}, void 0);
};
// src/lib/domTranslator.ts
var TRANSLATABLE_ATTRS = [
	"placeholder",
	"title",
	"aria-label"
];
var SKIP_TAGS = /* @__PURE__ */ new Set([
	"SCRIPT",
	"STYLE",
	"NOSCRIPT",
	"TEMPLATE",
	"TEXTAREA",
	"CODE",
	"PRE",
	"KBD",
	"SVG",
	"CANVAS",
	"MATH",
	"IFRAME",
	"AUDIO",
	"VIDEO"
]);
var EXACT_SKIP_RE = /^(?:123PDFWORLD|123pdfworld\.com|DocFlow|PDF|PDF\/A|PDF\/A-2b|OCR|AI|TTS|PWA|UPI|DSC|ISO|AES|AES-256|SHA-256|RTL|LTR|URL|API|HTTP|HTTPS|HTML|CSS|JSON|XML|CSV|TXT|MD|DOC|DOCX|XLS|XLSX|PPT|PPTX|PNG|JPG|JPEG|WEBP|GIF|BMP|SVG|MP4|MP3|WAV|ZIP|APK|EXE|DEB|DMG|MSI|RPM|AppImage|DPI|KB|MB|GB|TB|MS|FPS|HD|4K|2D|3D|QR|PIN|OTP|ID|OK|v?\d+(?:\.\d+)*[a-z]?|Ctrl\+[A-Za-z0-9]+|Cmd\+[A-Za-z0-9]+|Alt\+[A-Za-z0-9]+|Shift\+[A-Za-z0-9]+|Esc|Enter|Tab|Space)$/i;
var URL_OR_EMAIL_RE = /^(?:https?:\/\/\S+|mailto:\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\/[\w./-]+)$/i;
var STORAGE_PREFIX = "docflow-full-i18n-v1::";
var MAX_CACHE_ENTRIES = 2800;
var trackedTextMap = /* @__PURE__ */ new WeakMap();
var trackedAttrMap = /* @__PURE__ */ new WeakMap();
var activeTextNodes = /* @__PURE__ */ new Set();
var activeAttrElements = /* @__PURE__ */ new Set();
var langCaches = /* @__PURE__ */ new Map();
var knownTargetValues = /* @__PURE__ */ new Map();
var loadedFromStorage = /* @__PURE__ */ new Set();
var inFlightStrings = /* @__PURE__ */ new Map();
var saveTimers = /* @__PURE__ */ new Map();
var activeLang = "en";
var observer = null;
var isApplyingMutations = false;
var scanTimer = null;
var generation = 0;
var activeBatchCount = 0;
var serverEndpointAvailable = null;
var originalDocumentTitle = null;
var lastAppliedDocumentTitle = null;
var statusListeners = /* @__PURE__ */ new Set();
function notifyTranslatingStatus() {
	const busy = activeBatchCount > 0;
	statusListeners.forEach((fn) => fn(busy));
}
function subscribeDomTranslationStatus(fn) {
	statusListeners.add(fn);
	fn(activeBatchCount > 0);
	return () => {
		statusListeners.delete(fn);
	};
}
function isDomTranslating() {
	return activeBatchCount > 0;
}
function getKnownTargets(lang) {
	let set = knownTargetValues.get(lang);
	if (!set) {
		set = /* @__PURE__ */ new Set();
		knownTargetValues.set(lang, set);
	}
	return set;
}
function getLangCache(lang) {
	let cache = langCaches.get(lang);
	if (!cache) {
		cache = /* @__PURE__ */ new Map();
		langCaches.set(lang, cache);
	}
	if (!loadedFromStorage.has(lang) && typeof window !== "undefined") {
		loadedFromStorage.add(lang);
		const targets = getKnownTargets(lang);
		try {
			const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
			if (raw) {
				const parsed = JSON.parse(raw);
				for (const [k, v] of Object.entries(parsed)) if (typeof v === "string" && v.trim()) {
					cache.set(k, v);
					targets.add(v.trim());
				}
			}
		} catch {}
	}
	return cache;
}
function schedulePersistCache(lang) {
	if (typeof window === "undefined" || lang === "en") return;
	const existing = saveTimers.get(lang);
	if (existing !== void 0) window.clearTimeout(existing);
	const timerId = window.setTimeout(() => {
		saveTimers.delete(lang);
		const cache = langCaches.get(lang);
		if (!cache || cache.size === 0) return;
		try {
			const entries = Array.from(cache.entries());
			const trimmed = entries.length > MAX_CACHE_ENTRIES ? entries.slice(entries.length - MAX_CACHE_ENTRIES) : entries;
			const obj = {};
			for (const [k, v] of trimmed) obj[k] = v;
			window.localStorage.setItem(`${STORAGE_PREFIX}${lang}`, JSON.stringify(obj));
		} catch {}
	}, 450);
	saveTimers.set(lang, timerId);
}
/**
* Seeds Tier-0 instant built-in dictionary entries into the DOM translator cache
* so known UI strings translate synchronously at 0ms even offline.
*/
function seedDomTranslationGlossary(lang, pairs) {
	if (lang === "en" || pairs.length === 0) return;
	const cache = getLangCache(lang);
	const targets = getKnownTargets(lang);
	for (const [en, tr] of pairs) {
		const cleanEn = en.trim();
		const cleanTr = tr.trim();
		if (cleanEn && cleanTr) {
			targets.add(cleanTr);
			if (!cache.has(cleanEn)) cache.set(cleanEn, cleanTr);
		}
	}
}
function shouldTranslateText(raw) {
	const trimmed = raw.trim();
	if (!trimmed || trimmed.length > 1200) return false;
	if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
	if (EXACT_SKIP_RE.test(trimmed)) return false;
	if (URL_OR_EMAIL_RE.test(trimmed)) return false;
	if (/^[\w.\-()]+\.(?:pdf|png|jpe?g|webp|docx?|xlsx?|pptx?|mp4|zip|apk|exe|deb|dmg)$/i.test(trimmed)) return false;
	if (/^\d+(?:\.\d+)?\s*(?:B|KB|MB|GB|TB|ms|s|m|h|px|pt|dpi|fps|x\d+)$/i.test(trimmed)) return false;
	return true;
}
function isExcludedElement(el) {
	let curr = el;
	while (curr) {
		if (SKIP_TAGS.has(curr.tagName)) return true;
		if (curr.hasAttribute("data-no-translate") || curr.hasAttribute("data-page-number") || curr.getAttribute("translate") === "no" || curr.classList.contains("notranslate")) return true;
		const ce = curr.getAttribute("contenteditable");
		if (ce === "" || ce === "true") return true;
		curr = curr.parentElement;
	}
	return false;
}
function splitWhitespace(raw) {
	const leadMatch = raw.match(/^\s*/);
	const trailMatch = raw.match(/\s*$/);
	const lead = leadMatch ? leadMatch[0] : "";
	const trail = trailMatch ? trailMatch[0] : "";
	return {
		lead,
		core: raw.slice(lead.length, raw.length - trail.length),
		trail
	};
}
function getGoogleTargetCode(lang) {
	if (lang === "zh") return "zh-CN";
	return lang;
}
function isOfflineEnvironment() {
	if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
	if (typeof window !== "undefined") {
		const proto = window.location?.protocol || "";
		if (proto === "file:" || proto === "chrome-extension:") return true;
	}
	return false;
}
async function translateOneDirectGtx(text, targetCode) {
	const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(targetCode)}&dt=t&q=${encodeURIComponent(text)}`;
	const resp = await fetch(url);
	if (!resp.ok) throw new Error(`GTX HTTP ${resp.status}`);
	const data = await resp.json();
	return (Array.isArray(data?.[0]) ? data[0] : []).map((s) => Array.isArray(s) && typeof s[0] === "string" ? s[0] : "").join("").trim() || text;
}
async function translateBatchChunk(texts, lang) {
	if (texts.length === 0) return [];
	const targetCode = getGoogleTargetCode(lang);
	if (!isOfflineEnvironment() && serverEndpointAvailable !== false) try {
		const resp = await fetch("/api/translate/google", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				texts,
				targetLang: targetCode,
				sourceLang: "en"
			})
		});
		const ct = resp.headers.get("content-type") || "";
		if (resp.status === 404 || !ct.includes("application/json")) serverEndpointAvailable = false;
		else if (resp.ok) {
			serverEndpointAvailable = true;
			const data = await resp.json();
			if (Array.isArray(data.translations) && data.translations.length === texts.length) return data.translations.map((tr, idx) => String(tr || "").trim() || texts[idx]);
		}
	} catch {}
	if (typeof navigator !== "undefined" && navigator.onLine === false) return texts;
	if (texts.length === 1) try {
		return [await translateOneDirectGtx(texts[0], targetCode)];
	} catch {
		return texts;
	}
	try {
		const translatedJoined = await translateOneDirectGtx(texts.map((t, pos) => `[[${pos}]] ${t}`).join("\n"), targetCode);
		const markerRe = /\[\[\s*(\d+)\s*\]\]/g;
		const hits = [];
		let m;
		while ((m = markerRe.exec(translatedJoined)) !== null) hits.push({
			pos: Number(m[1]),
			start: m.index,
			end: m.index + m[0].length
		});
		if (hits.length === texts.length) {
			const out = texts.slice();
			for (let h = 0; h < hits.length; h++) {
				const cur = hits[h];
				const nextStart = h + 1 < hits.length ? hits[h + 1].start : translatedJoined.length;
				const segText = translatedJoined.slice(cur.end, nextStart).trim();
				if (cur.pos >= 0 && cur.pos < texts.length && segText) out[cur.pos] = segText;
			}
			return out;
		}
	} catch {}
	const out = texts.slice();
	const CONCURRENCY = 4;
	let nextIdx = 0;
	const worker = async () => {
		while (nextIdx < texts.length) {
			const idx = nextIdx++;
			try {
				out[idx] = await translateOneDirectGtx(texts[idx], targetCode);
			} catch {
				out[idx] = texts[idx];
			}
		}
	};
	await Promise.all(Array.from({ length: Math.min(CONCURRENCY, texts.length) }, worker));
	return out;
}
function applyTranslationToTarget(target, translatedCore, lang) {
	if (!translatedCore) return;
	isApplyingMutations = true;
	try {
		if (target.kind === "text") {
			if (!target.node.isConnected) return;
			const nextValue = `${target.lead}${translatedCore}${target.trail}`;
			if (target.node.nodeValue !== nextValue) target.node.nodeValue = nextValue;
			trackedTextMap.set(target.node, {
				original: target.original,
				lastApplied: nextValue,
				lang
			});
			activeTextNodes.add(target.node);
		} else {
			if (!target.el.isConnected) return;
			if (target.el.getAttribute(target.attr) !== translatedCore) target.el.setAttribute(target.attr, translatedCore);
			const existing = trackedAttrMap.get(target.el) || {};
			existing[target.attr] = {
				original: target.original,
				lastApplied: translatedCore,
				lang
			};
			trackedAttrMap.set(target.el, existing);
			activeAttrElements.add(target.el);
		}
	} finally {
		isApplyingMutations = false;
	}
}
function restoreAllToEnglish() {
	isApplyingMutations = true;
	try {
		activeTextNodes.forEach((node) => {
			if (!node.isConnected) return;
			const entry = trackedTextMap.get(node);
			if (entry && node.nodeValue === entry.lastApplied) node.nodeValue = entry.original;
			trackedTextMap.delete(node);
		});
		activeTextNodes.clear();
		activeAttrElements.forEach((el) => {
			if (!el.isConnected) return;
			const map = trackedAttrMap.get(el);
			if (map) for (const attr of TRANSLATABLE_ATTRS) {
				const entry = map[attr];
				if (entry && el.getAttribute(attr) === entry.lastApplied) el.setAttribute(attr, entry.original);
			}
			trackedAttrMap.delete(el);
		});
		activeAttrElements.clear();
		if (typeof document !== "undefined" && originalDocumentTitle && document.title === lastAppliedDocumentTitle) document.title = originalDocumentTitle;
		lastAppliedDocumentTitle = null;
	} finally {
		isApplyingMutations = false;
	}
}
function collectPendingTargets(root, lang) {
	const targets = [];
	const cache = getLangCache(lang);
	const knownTargets = getKnownTargets(lang);
	const inspectTextNode = (node) => {
		if (!node.isConnected) return;
		if (isExcludedElement(node.parentElement)) return;
		const currentVal = node.nodeValue || "";
		if (!currentVal.trim()) return;
		const existing = trackedTextMap.get(node);
		let sourceFull;
		if (existing) {
			if (currentVal === existing.lastApplied) {
				if (existing.lang === lang) return;
				sourceFull = existing.original;
			} else sourceFull = currentVal;
		} else sourceFull = currentVal;
		const { lead, core, trail } = splitWhitespace(sourceFull);
		if (!shouldTranslateText(core)) return;
		if (!existing && knownTargets.has(core) && !cache.has(core)) return;
		const cached = cache.get(core);
		if (cached) {
			applyTranslationToTarget({
				kind: "text",
				node,
				original: sourceFull,
				lead,
				core,
				trail
			}, cached, lang);
			return;
		}
		targets.push({
			kind: "text",
			node,
			original: sourceFull,
			lead,
			core,
			trail
		});
	};
	const inspectElementAttrs = (el) => {
		if (!el.isConnected || isExcludedElement(el)) return;
		const map = trackedAttrMap.get(el);
		for (const attr of TRANSLATABLE_ATTRS) {
			const currentVal = el.getAttribute(attr);
			if (!currentVal || !currentVal.trim()) continue;
			const existing = map?.[attr];
			let sourceVal;
			if (existing) {
				if (currentVal === existing.lastApplied) {
					if (existing.lang === lang) continue;
					sourceVal = existing.original;
				} else sourceVal = currentVal;
			} else sourceVal = currentVal;
			const core = sourceVal.trim();
			if (!shouldTranslateText(core)) continue;
			const cached = cache.get(core);
			if (cached) {
				applyTranslationToTarget({
					kind: "attr",
					el,
					attr,
					original: sourceVal,
					core
				}, cached, lang);
				continue;
			}
			targets.push({
				kind: "attr",
				el,
				attr,
				original: sourceVal,
				core
			});
		}
	};
	if (root.nodeType === Node.TEXT_NODE) {
		inspectTextNode(root);
		return targets;
	}
	if (root.nodeType === Node.ELEMENT_NODE) {
		const el = root;
		if (isExcludedElement(el)) return targets;
		inspectElementAttrs(el);
	}
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode(node) {
		if (node.nodeType === Node.ELEMENT_NODE) {
			const el = node;
			if (SKIP_TAGS.has(el.tagName) || el.hasAttribute("data-no-translate") || el.hasAttribute("data-page-number") || el.getAttribute("translate") === "no" || el.classList.contains("notranslate")) return NodeFilter.FILTER_REJECT;
			return NodeFilter.FILTER_ACCEPT;
		}
		return NodeFilter.FILTER_ACCEPT;
	} });
	let current = walker.nextNode();
	while (current) {
		if (current.nodeType === Node.TEXT_NODE) inspectTextNode(current);
		else if (current.nodeType === Node.ELEMENT_NODE) inspectElementAttrs(current);
		current = walker.nextNode();
	}
	return targets;
}
async function translateDocumentTitle(lang, gen) {
	if (typeof document === "undefined") return;
	const currTitle = document.title;
	if (!currTitle) return;
	if (!originalDocumentTitle || lastAppliedDocumentTitle && currTitle !== lastAppliedDocumentTitle) originalDocumentTitle = currTitle;
	const sourceTitle = originalDocumentTitle;
	if (!shouldTranslateText(sourceTitle)) return;
	const cache = getLangCache(lang);
	const cached = cache.get(sourceTitle);
	if (cached) {
		if (gen === generation && activeLang === lang) {
			document.title = cached;
			lastAppliedDocumentTitle = cached;
		}
		return;
	}
	try {
		const [translated] = await translateBatchChunk([sourceTitle], lang);
		if (translated && translated !== sourceTitle) {
			cache.set(sourceTitle, translated);
			schedulePersistCache(lang);
		}
		if (gen === generation && activeLang === lang && translated) {
			document.title = translated;
			lastAppliedDocumentTitle = translated;
		}
	} catch {}
}
async function processPendingTargets(targets, lang, gen) {
	if (targets.length === 0 || lang === "en") return;
	const cache = getLangCache(lang);
	const byCore = /* @__PURE__ */ new Map();
	const uniqueStrings = [];
	for (const t of targets) {
		let list = byCore.get(t.core);
		if (!list) {
			list = [];
			byCore.set(t.core, list);
			uniqueStrings.push(t.core);
		}
		list.push(t);
	}
	const toFetch = [];
	const waitingInFlight = [];
	for (const core of uniqueStrings) {
		const hit = cache.get(core);
		if (hit) {
			if (gen === generation && activeLang === lang) byCore.get(core)?.forEach((t) => applyTranslationToTarget(t, hit, lang));
			continue;
		}
		const flightKey = `${lang}::${core}`;
		const existingFlight = inFlightStrings.get(flightKey);
		if (existingFlight) waitingInFlight.push({
			core,
			promise: existingFlight
		});
		else toFetch.push(core);
	}
	if (waitingInFlight.length > 0) waitingInFlight.forEach(({ core, promise }) => {
		promise.then((translated) => {
			if (gen === generation && activeLang === lang && translated) byCore.get(core)?.forEach((t) => applyTranslationToTarget(t, translated, lang));
		});
	});
	if (toFetch.length === 0) return;
	const chunks = [];
	let cursor = 0;
	while (cursor < toFetch.length) {
		const chunk = [];
		let chars = 0;
		while (cursor < toFetch.length && chunk.length < 32) {
			const s = toFetch[cursor];
			if (chunk.length > 0 && chars + s.length + 12 > 1400) break;
			chunk.push(s);
			chars += s.length + 12;
			cursor++;
		}
		chunks.push(chunk);
	}
	const chunkResolvers = /* @__PURE__ */ new Map();
	for (const s of toFetch) {
		const flightKey = `${lang}::${s}`;
		const p = new Promise((resolve) => {
			chunkResolvers.set(flightKey, resolve);
		});
		inFlightStrings.set(flightKey, p);
	}
	activeBatchCount += 1;
	notifyTranslatingStatus();
	try {
		const MAX_PARALLEL = 3;
		let chunkCursor = 0;
		const runWorker = async () => {
			while (chunkCursor < chunks.length) {
				const chunk = chunks[chunkCursor++];
				try {
					const translatedList = await translateBatchChunk(chunk, lang);
					let cacheUpdated = false;
					for (let i = 0; i < chunk.length; i++) {
						const orig = chunk[i];
						const tr = (translatedList[i] || "").trim() || orig;
						if (tr && tr !== orig) {
							cache.set(orig, tr);
							getKnownTargets(lang).add(tr);
							cacheUpdated = true;
						}
						const flightKey = `${lang}::${orig}`;
						chunkResolvers.get(flightKey)?.(tr);
						inFlightStrings.delete(flightKey);
						if (gen === generation && activeLang === lang && tr) byCore.get(orig)?.forEach((t) => applyTranslationToTarget(t, tr, lang));
					}
					if (cacheUpdated) schedulePersistCache(lang);
				} catch {
					for (const orig of chunk) {
						const flightKey = `${lang}::${orig}`;
						chunkResolvers.get(flightKey)?.(orig);
						inFlightStrings.delete(flightKey);
					}
				}
			}
		};
		await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL, chunks.length) }, runWorker));
	} finally {
		activeBatchCount = Math.max(0, activeBatchCount - 1);
		notifyTranslatingStatus();
	}
}
function scheduleFullScan() {
	if (typeof window === "undefined" || activeLang === "en") return;
	if (scanTimer !== null) window.clearTimeout(scanTimer);
	const scheduledLang = activeLang;
	const scheduledGen = generation;
	scanTimer = window.setTimeout(() => {
		scanTimer = null;
		if (scheduledGen !== generation || activeLang !== scheduledLang || !document.body) return;
		const pending = collectPendingTargets(document.body, scheduledLang);
		if (pending.length > 0) processPendingTargets(pending, scheduledLang, scheduledGen);
	}, 45);
}
function ensureObserverRunning() {
	if (observer || typeof MutationObserver === "undefined" || typeof document === "undefined" || !document.body) return;
	observer = new MutationObserver((mutations) => {
		if (isApplyingMutations || activeLang === "en") return;
		let hasRelevantChange = false;
		for (const m of mutations) {
			if (m.type === "childList" && m.addedNodes.length > 0) {
				hasRelevantChange = true;
				break;
			}
			if (m.type === "characterData") {
				hasRelevantChange = true;
				break;
			}
			if (m.type === "attributes") {
				hasRelevantChange = true;
				break;
			}
		}
		if (hasRelevantChange) scheduleFullScan();
	});
	observer.observe(document.body, {
		childList: true,
		subtree: true,
		characterData: true,
		attributes: true,
		attributeFilter: TRANSLATABLE_ATTRS
	});
}
function stopObserver() {
	if (observer) {
		observer.disconnect();
		observer = null;
	}
	if (scanTimer !== null && typeof window !== "undefined") {
		window.clearTimeout(scanTimer);
		scanTimer = null;
	}
}
/**
* Activates full-website translation for `lang` (or cleanly restores English when `lang === 'en'`).
*/
function applyFullWebsiteTranslation(lang) {
	if (typeof document === "undefined") return;
	generation += 1;
	const myGen = generation;
	activeLang = lang;
	if (lang === "en") {
		stopObserver();
		restoreAllToEnglish();
		return;
	}
	const runPass = () => {
		if (myGen !== generation || activeLang !== lang || !document.body) return;
		ensureObserverRunning();
		const pending = collectPendingTargets(document.body, lang);
		translateDocumentTitle(lang, myGen);
		if (pending.length > 0) processPendingTargets(pending, lang, myGen);
	};
	if (document.body) {
		runPass();
		window.requestAnimationFrame(() => {
			runPass();
		});
	} else window.addEventListener("DOMContentLoaded", runPass, { once: true });
}
/**
* Triggers a lightweight re-scan (e.g. after switching workspace tabs or updating document.title).
*/
function refreshFullWebsiteTranslation() {
	if (typeof document === "undefined" || activeLang === "en") return;
	translateDocumentTitle(activeLang, generation);
	scheduleFullScan();
}
// src/lib/i18n.ts
var UI_LANGUAGES = [
	{
		code: "en",
		nativeName: "English",
		englishName: "English",
		bcp47: "en-US",
		dir: "ltr"
	},
	{
		code: "hi",
		nativeName: "हिन्दी",
		englishName: "Hindi",
		bcp47: "hi-IN",
		dir: "ltr"
	},
	{
		code: "te",
		nativeName: "తెలుగు",
		englishName: "Telugu",
		bcp47: "te-IN",
		dir: "ltr"
	},
	{
		code: "ta",
		nativeName: "தமிழ்",
		englishName: "Tamil",
		bcp47: "ta-IN",
		dir: "ltr"
	},
	{
		code: "kn",
		nativeName: "ಕನ್ನಡ",
		englishName: "Kannada",
		bcp47: "kn-IN",
		dir: "ltr"
	},
	{
		code: "ml",
		nativeName: "മലയാളം",
		englishName: "Malayalam",
		bcp47: "ml-IN",
		dir: "ltr"
	},
	{
		code: "bn",
		nativeName: "বাংলা",
		englishName: "Bengali",
		bcp47: "bn-IN",
		dir: "ltr"
	},
	{
		code: "mr",
		nativeName: "मराठी",
		englishName: "Marathi",
		bcp47: "mr-IN",
		dir: "ltr"
	},
	{
		code: "gu",
		nativeName: "ગુજરાતી",
		englishName: "Gujarati",
		bcp47: "gu-IN",
		dir: "ltr"
	},
	{
		code: "pa",
		nativeName: "ਪੰਜਾਬੀ",
		englishName: "Punjabi",
		bcp47: "pa-IN",
		dir: "ltr"
	},
	{
		code: "ur",
		nativeName: "اردو",
		englishName: "Urdu",
		bcp47: "ur-PK",
		dir: "rtl"
	},
	{
		code: "ar",
		nativeName: "العربية",
		englishName: "Arabic",
		bcp47: "ar-SA",
		dir: "rtl"
	},
	{
		code: "es",
		nativeName: "Español",
		englishName: "Spanish",
		bcp47: "es-ES",
		dir: "ltr"
	},
	{
		code: "fr",
		nativeName: "Français",
		englishName: "French",
		bcp47: "fr-FR",
		dir: "ltr"
	},
	{
		code: "de",
		nativeName: "Deutsch",
		englishName: "German",
		bcp47: "de-DE",
		dir: "ltr"
	},
	{
		code: "pt",
		nativeName: "Português",
		englishName: "Portuguese",
		bcp47: "pt-BR",
		dir: "ltr"
	},
	{
		code: "ru",
		nativeName: "Русский",
		englishName: "Russian",
		bcp47: "ru-RU",
		dir: "ltr"
	},
	{
		code: "zh",
		nativeName: "中文",
		englishName: "Chinese",
		bcp47: "zh-CN",
		dir: "ltr"
	},
	{
		code: "ja",
		nativeName: "日本語",
		englishName: "Japanese",
		bcp47: "ja-JP",
		dir: "ltr"
	},
	{
		code: "ko",
		nativeName: "한국어",
		englishName: "Korean",
		bcp47: "ko-KR",
		dir: "ltr"
	}
];
var EN_DICT = {
	"nav.library": "Library",
	"nav.viewer": "Viewer & Editor",
	"nav.scanner": "Scanner",
	"nav.organizer": "Organize",
	"nav.tools": "PDF Tools",
	"nav.ocrConvert": "OCR & Convert",
	"nav.downloads": "Downloads",
	"header.language": "Language",
	"header.searchPlaceholder": "Search documents...",
	"tools.suiteTitle": "PDF Tools Suite",
	"tools.subtitle": "100% Local & ISO Compliant",
	"tools.filterPlaceholder": "Filter 16 PDF tools...",
	"tools.catCore": "Core PDF",
	"tools.catConvert": "Convert to PDF",
	"tools.catPro": "Pro & Security",
	"tools.pageNumbers": "Add Page Numbers",
	"tools.watermark": "Add Watermark",
	"tools.crop": "Crop PDF",
	"tools.unlock": "Unlock PDF",
	"tools.repair": "Repair PDF",
	"tools.pdfa": "PDF to PDF/A-2b",
	"tools.markdown": "PDF to Markdown",
	"tools.wordToPdf": "Word to PDF",
	"tools.excelToPdf": "Excel to PDF",
	"tools.pptToPdf": "PowerPoint to PDF",
	"tools.htmlToPdf": "HTML to PDF",
	"tools.forms": "PDF Forms",
	"tools.compare": "Compare PDF",
	"tools.redact": "Permanent Redact",
	"tools.printReady": "Print-Ready PDF",
	"tools.batchProcess": "Batch PDF Processor",
	"tools.run": "Run",
	"tools.processing": "Processing locally...",
	"tools.downloadPdf": "Download PDF",
	"tools.saveToLibrary": "Save to Library",
	"tools.savedInLibrary": "Saved in Library",
	"tools.chooseLocalPdf": "Choose Local PDF",
	"tools.sourcePdf": "Source PDF Document"
};
var TRANSLATIONS = {
	en: EN_DICT,
	hi: {
		"nav.library": "लाइब्रेरी",
		"nav.viewer": "व्यूअर और एडिटर",
		"nav.scanner": "स्कैनर",
		"nav.organizer": "व्यवस्थित करें",
		"nav.tools": "PDF टूल्स",
		"nav.ocrConvert": "OCR और कन्वर्ट",
		"nav.downloads": "डाउनलोड",
		"header.language": "भाषा",
		"header.searchPlaceholder": "दस्तावेज़ खोजें...",
		"tools.suiteTitle": "PDF टूल्स सूट",
		"tools.subtitle": "100% लोकल और ISO मानक",
		"tools.filterPlaceholder": "14 PDF टूल्स खोजें...",
		"tools.catCore": "मुख्य PDF टूल्स",
		"tools.catConvert": "PDF में बदलें",
		"tools.catPro": "प्रो और सुरक्षा",
		"tools.pageNumbers": "पेज नंबर जोड़ें",
		"tools.watermark": "वॉटरमार्क जोड़ें",
		"tools.crop": "PDF क्रॉप करें",
		"tools.unlock": "PDF अनलॉक करें",
		"tools.repair": "PDF रिपेयर करें",
		"tools.pdfa": "PDF से PDF/A-2b",
		"tools.markdown": "PDF से Markdown",
		"tools.wordToPdf": "Word से PDF",
		"tools.excelToPdf": "Excel से PDF",
		"tools.pptToPdf": "PowerPoint से PDF",
		"tools.htmlToPdf": "HTML से PDF",
		"tools.forms": "PDF फ़ॉर्म",
		"tools.compare": "PDF तुलना करें",
		"tools.redact": "स्थायी रिडैक्ट",
		"tools.run": "चलाएँ",
		"tools.processing": "लोकल प्रोसेसिंग...",
		"tools.downloadPdf": "PDF डाउनलोड करें",
		"tools.saveToLibrary": "लाइब्रेरी में सहेजें",
		"tools.savedInLibrary": "लाइब्रेरी में सहेजा गया",
		"tools.chooseLocalPdf": "लोकल PDF चुनें",
		"tools.sourcePdf": "स्रोत PDF दस्तावेज़"
	},
	te: {
		"nav.library": "లైబ్రరీ",
		"nav.viewer": "వ్యూయర్ & ఎడిటర్",
		"nav.scanner": "స్కానర్",
		"nav.organizer": "ఆర్గనైజ్",
		"nav.tools": "PDF టూల్స్",
		"nav.ocrConvert": "OCR & కన్వర్ట్",
		"nav.downloads": "డౌన్‌లోడ్స్",
		"header.language": "భాష",
		"header.searchPlaceholder": "డాక్యుమెంట్లను వెతకండి...",
		"tools.suiteTitle": "PDF టూల్స్ సూట్",
		"tools.subtitle": "100% లోకల్ & ISO ప్రమాణం",
		"tools.filterPlaceholder": "14 PDF టూల్స్ ఫిల్టర్ చేయండి...",
		"tools.catCore": "ముఖ్య PDF టూల్స్",
		"tools.catConvert": "PDF లోకి మార్చండి",
		"tools.catPro": "ప్రో & భద్రత",
		"tools.pageNumbers": "పేజీ నంబర్లు జోడించండి",
		"tools.watermark": "వాటర్‌మార్క్ జోడించండి",
		"tools.crop": "PDF క్రాప్ చేయండి",
		"tools.unlock": "PDF అన్‌లాక్ చేయండి",
		"tools.repair": "PDF రిపేర్ చేయండి",
		"tools.pdfa": "PDF నుండి PDF/A-2b",
		"tools.markdown": "PDF నుండి Markdown",
		"tools.wordToPdf": "Word నుండి PDF",
		"tools.excelToPdf": "Excel నుండి PDF",
		"tools.pptToPdf": "PowerPoint నుండి PDF",
		"tools.htmlToPdf": "HTML నుండి PDF",
		"tools.forms": "PDF ఫారమ్‌లు",
		"tools.compare": "PDF పోల్చండి",
		"tools.redact": "శాశ్వత రిడాక్షన్",
		"tools.run": "నడుపు",
		"tools.processing": "లోకల్‌గా ప్రాసెస్ అవుతోంది...",
		"tools.downloadPdf": "PDF డౌన్‌లోడ్ చేయండి",
		"tools.saveToLibrary": "లైబ్రరీలో సేవ్ చేయండి",
		"tools.savedInLibrary": "లైబ్రరీలో సేవ్ అయింది",
		"tools.chooseLocalPdf": "లోకల్ PDF ఎంచుకోండి",
		"tools.sourcePdf": "మూల PDF డాక్యుమెంట్"
	},
	ta: {
		"nav.library": "நூலகம்",
		"nav.viewer": "காட்சி & திருத்தி",
		"nav.scanner": "ஸ்கேனர்",
		"nav.organizer": "ஒழுங்கமை",
		"nav.tools": "PDF கருவிகள்",
		"nav.ocrConvert": "OCR & மாற்று",
		"nav.downloads": "பதிவிறக்கங்கள்",
		"header.language": "மொழி",
		"tools.suiteTitle": "PDF கருவிகள் தொகுப்பு",
		"tools.subtitle": "100% உள்ளூர் & ISO தரம்",
		"tools.catCore": "முக்கிய PDF",
		"tools.catConvert": "PDF ஆக மாற்று",
		"tools.catPro": "ப்ரோ & பாதுகாப்பு",
		"tools.pageNumbers": "பக்க எண்கள் சேர்",
		"tools.watermark": "வாட்டர்மார்க் சேர்",
		"tools.crop": "PDF வெட்டு",
		"tools.unlock": "PDF திற",
		"tools.repair": "PDF சரிசெய்",
		"tools.pdfa": "PDF → PDF/A-2b",
		"tools.markdown": "PDF → Markdown",
		"tools.wordToPdf": "Word → PDF",
		"tools.excelToPdf": "Excel → PDF",
		"tools.pptToPdf": "PowerPoint → PDF",
		"tools.htmlToPdf": "HTML → PDF",
		"tools.forms": "PDF படிவங்கள்",
		"tools.compare": "PDF ஒப்பிடு",
		"tools.redact": "நிரந்தர மறைப்பு",
		"tools.run": "இயக்கு",
		"tools.processing": "செயலாக்கப்படுகிறது...",
		"tools.downloadPdf": "PDF பதிவிறக்கு",
		"tools.saveToLibrary": "நூலகத்தில் சேமி",
		"tools.savedInLibrary": "நூலகத்தில் சேமிக்கப்பட்டது",
		"tools.chooseLocalPdf": "PDF கோப்பைத் தேர்ந்தெடு",
		"tools.sourcePdf": "மூல PDF ஆவணம்"
	},
	kn: {
		"nav.library": "ಲೈಬ್ರರಿ",
		"nav.viewer": "ವೀಕ್ಷಕ ಮತ್ತು ಸಂಪಾದಕ",
		"nav.scanner": "ಸ್ಕ್ಯಾನರ್",
		"nav.organizer": "ಸಂಘಟಿಸಿ",
		"nav.tools": "PDF ಉಪಕರಣಗಳು",
		"nav.ocrConvert": "OCR ಮತ್ತು ಪರಿವರ್ತನೆ",
		"nav.downloads": "ಡೌನ್‌ಲೋಡ್‌ಗಳು",
		"header.language": "ಭಾಷೆ",
		"tools.suiteTitle": "PDF ಉಪಕರಣಗಳ ಸೂಟ್",
		"tools.pageNumbers": "ಪುಟ ಸಂಖ್ಯೆ ಸೇರಿಸಿ",
		"tools.watermark": "ವಾಟರ್‌ಮಾರ್ಕ್ ಸೇರಿಸಿ",
		"tools.crop": "PDF ಕ್ರಾಪ್ ಮಾಡಿ",
		"tools.unlock": "PDF ಅನ್‌ಲಾಕ್ ಮಾಡಿ",
		"tools.repair": "PDF ದುರಸ್ತಿ ಮಾಡಿ",
		"tools.forms": "PDF ಫಾರ್ಮ್‌ಗಳು",
		"tools.compare": "PDF ಹೋಲಿಸಿ",
		"tools.redact": "ಶಾಶ್ವತ ಮರೆಮಾಚುವಿಕೆ",
		"tools.downloadPdf": "PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ",
		"tools.saveToLibrary": "ಲೈಬ್ರರಿಯಲ್ಲಿ ಉಳಿಸಿ"
	},
	ml: {
		"nav.library": "ലൈബ്രറി",
		"nav.viewer": "വ്യൂവർ & എഡിറ്റർ",
		"nav.scanner": "സ്കാനർ",
		"nav.organizer": "ക്രമീകരിക്കുക",
		"nav.tools": "PDF ടൂളുകൾ",
		"nav.ocrConvert": "OCR & കൺവേർട്ട്",
		"nav.downloads": "ഡൗൺലോഡുകൾ",
		"header.language": "ഭാഷ",
		"tools.suiteTitle": "PDF ടൂൾസ് സ്യൂട്ട്",
		"tools.pageNumbers": "പേജ് നമ്പറുകൾ ചേർക്കുക",
		"tools.watermark": "വാട്ടർമാർക്ക് ചേർക്കുക",
		"tools.crop": "PDF ക്രോപ്പ് ചെയ്യുക",
		"tools.unlock": "PDF അൺലോക്ക് ചെയ്യുക",
		"tools.repair": "PDF റിപ്പയർ ചെയ്യുക",
		"tools.forms": "PDF ഫോമുകൾ",
		"tools.compare": "PDF താരതമ്യം ചെയ്യുക",
		"tools.redact": "സ്ഥിരമായ റിഡാക്ഷൻ",
		"tools.downloadPdf": "PDF ഡൗൺലോഡ്",
		"tools.saveToLibrary": "ലൈബ്രറിയിൽ സേവ് ചെയ്യുക"
	},
	bn: {
		"nav.library": "লাইব্রেরি",
		"nav.viewer": "ভিউয়ার ও এডিটর",
		"nav.scanner": "স্ক্যানার",
		"nav.organizer": "সাজান",
		"nav.tools": "PDF টুলস",
		"nav.ocrConvert": "OCR ও কনভার্ট",
		"nav.downloads": "ডাউনলোড",
		"header.language": "ভাষা",
		"tools.suiteTitle": "PDF টুলস স্যুট",
		"tools.pageNumbers": "পৃষ্ঠা নম্বর যোগ করুন",
		"tools.watermark": "ওয়াটারমার্ক যোগ করুন",
		"tools.crop": "PDF ক্রপ করুন",
		"tools.unlock": "PDF আনলক করুন",
		"tools.repair": "PDF মেরামত করুন",
		"tools.forms": "PDF ফর্ম",
		"tools.compare": "PDF তুলনা করুন",
		"tools.redact": "স্থায়ী রিড্যাকশন",
		"tools.downloadPdf": "PDF ডাউনলোড করুন",
		"tools.saveToLibrary": "লাইব্রেরিতে সংরক্ষণ করুন"
	},
	mr: {
		"nav.library": "लायब्ररी",
		"nav.viewer": "व्ह्यूअर व एडिटर",
		"nav.scanner": "स्कॅनर",
		"nav.organizer": "व्यवस्थित करा",
		"nav.tools": "PDF साधने",
		"nav.ocrConvert": "OCR व रूपांतरण",
		"nav.downloads": "डाउनलोड्स",
		"header.language": "भाषा",
		"tools.suiteTitle": "PDF साधने संच",
		"tools.pageNumbers": "पृष्ठ क्रमांक जोडा",
		"tools.watermark": "वॉटरमार्क जोडा",
		"tools.crop": "PDF क्रॉप करा",
		"tools.unlock": "PDF अनलॉक करा",
		"tools.repair": "PDF दुरुस्त करा",
		"tools.forms": "PDF फॉर्म",
		"tools.compare": "PDF तुलना करा",
		"tools.redact": "कायमचे रिडॅक्ट करा",
		"tools.downloadPdf": "PDF डाउनलोड करा",
		"tools.saveToLibrary": "लायब्ररीत जतन करा"
	},
	gu: {
		"nav.library": "લાઇબ્રેરી",
		"nav.viewer": "વ્યૂઅર અને એડિટર",
		"nav.scanner": "સ્કેનર",
		"nav.organizer": "ગોઠવો",
		"nav.tools": "PDF ટૂલ્સ",
		"nav.ocrConvert": "OCR અને કન્વર્ટ",
		"nav.downloads": "ડાઉનલોડ્સ",
		"header.language": "ભાષા",
		"tools.suiteTitle": "PDF ટૂલ્સ સ્યુટ",
		"tools.pageNumbers": "પેજ નંબર ઉમેરો",
		"tools.watermark": "વોટરમાર્ક ઉમેરો",
		"tools.crop": "PDF ક્રોપ કરો",
		"tools.unlock": "PDF અનલોક કરો",
		"tools.repair": "PDF રિપેર કરો",
		"tools.forms": "PDF ફોર્મ્સ",
		"tools.compare": "PDF સરખાવો",
		"tools.redact": "કાયમી રિડેક્ટ",
		"tools.downloadPdf": "PDF ડાઉનલોડ કરો",
		"tools.saveToLibrary": "લાઇબ્રેરીમાં સાચવો"
	},
	pa: {
		"nav.library": "ਲਾਇਬ੍ਰੇਰੀ",
		"nav.viewer": "ਵਿਊਅਰ ਅਤੇ ਐਡੀਟਰ",
		"nav.scanner": "ਸਕੈਨਰ",
		"nav.organizer": "ਵਿਵਸਥਿਤ ਕਰੋ",
		"nav.tools": "PDF ਟੂਲਜ਼",
		"nav.ocrConvert": "OCR ਅਤੇ ਕਨਵਰਟ",
		"nav.downloads": "ਡਾਊਨਲੋਡ",
		"header.language": "ਭਾਸ਼ਾ",
		"tools.suiteTitle": "PDF ਟੂਲਜ਼ ਸੂਟ",
		"tools.pageNumbers": "ਪੰਨਾ ਨੰਬਰ ਸ਼ਾਮਲ ਕਰੋ",
		"tools.watermark": "ਵਾਟਰਮਾਰਕ ਸ਼ਾਮਲ ਕਰੋ",
		"tools.crop": "PDF ਕ੍ਰੌਪ ਕਰੋ",
		"tools.unlock": "PDF ਅਨਲੌਕ ਕਰੋ",
		"tools.repair": "PDF ਰਿਪੇਅਰ ਕਰੋ",
		"tools.forms": "PDF ਫਾਰਮ",
		"tools.compare": "PDF ਤੁਲਨਾ ਕਰੋ",
		"tools.redact": "ਪੱਕੀ ਰਿਡੈਕਸ਼ਨ",
		"tools.downloadPdf": "PDF ਡਾਊਨਲੋਡ ਕਰੋ",
		"tools.saveToLibrary": "ਲਾਇਬ੍ਰੇਰੀ ਵਿੱਚ ਸੇਵ ਕਰੋ"
	},
	ur: {
		"nav.library": "لائبریری",
		"nav.viewer": "ویور اور ایڈیٹر",
		"nav.scanner": "اسکینر",
		"nav.organizer": "ترتیب دیں",
		"nav.tools": "PDF ٹولز",
		"nav.ocrConvert": "OCR اور کنورٹ",
		"nav.downloads": "ڈاؤن لوڈز",
		"header.language": "زبان",
		"tools.suiteTitle": "PDF ٹولز سوٹ",
		"tools.subtitle": "100% مقامی اور ISO معیار",
		"tools.catCore": "بنیادی PDF",
		"tools.catConvert": "PDF میں تبدیل کریں",
		"tools.catPro": "پرو اور سیکیورٹی",
		"tools.pageNumbers": "صفحہ نمبر شامل کریں",
		"tools.watermark": "واٹر مارک شامل کریں",
		"tools.crop": "PDF کراپ کریں",
		"tools.unlock": "PDF ان لاک کریں",
		"tools.repair": "PDF مرمت کریں",
		"tools.forms": "PDF فارمز",
		"tools.compare": "PDF موازنہ کریں",
		"tools.redact": "مستقل اخفاء",
		"tools.run": "چلائیں",
		"tools.downloadPdf": "PDF ڈاؤن لوڈ کریں",
		"tools.saveToLibrary": "لائبریری میں محفوظ کریں"
	},
	ar: {
		"nav.library": "المكتبة",
		"nav.viewer": "العارض والمحرر",
		"nav.scanner": "الماسح الضوئي",
		"nav.organizer": "تنظيم",
		"nav.tools": "أدوات PDF",
		"nav.ocrConvert": "OCR والتحويل",
		"nav.downloads": "التنزيلات",
		"header.language": "اللغة",
		"header.searchPlaceholder": "البحث في المستندات...",
		"tools.suiteTitle": "مجموعة أدوات PDF",
		"tools.subtitle": "محلي 100% ومتوافق مع ISO",
		"tools.filterPlaceholder": "تصفية 14 أداة PDF...",
		"tools.catCore": "أدوات PDF الأساسية",
		"tools.catConvert": "التحويل إلى PDF",
		"tools.catPro": "الأدوات المتقدمة والأمان",
		"tools.pageNumbers": "إضافة أرقام الصفحات",
		"tools.watermark": "إضافة علامة مائية",
		"tools.crop": "قص PDF",
		"tools.unlock": "إلغاء قفل PDF",
		"tools.repair": "إصلاح PDF",
		"tools.pdfa": "PDF إلى PDF/A-2b",
		"tools.markdown": "PDF إلى Markdown",
		"tools.wordToPdf": "Word إلى PDF",
		"tools.excelToPdf": "Excel إلى PDF",
		"tools.pptToPdf": "PowerPoint إلى PDF",
		"tools.htmlToPdf": "HTML إلى PDF",
		"tools.forms": "نماذج PDF",
		"tools.compare": "مقارنة PDF",
		"tools.redact": "تنقيح دائم",
		"tools.run": "تشغيل",
		"tools.processing": "جارٍ المعالجة محلياً...",
		"tools.downloadPdf": "تنزيل PDF",
		"tools.saveToLibrary": "حفظ في المكتبة",
		"tools.savedInLibrary": "محفوظ في المكتبة",
		"tools.chooseLocalPdf": "اختر ملف PDF محلي",
		"tools.sourcePdf": "مستند PDF المصدر"
	},
	es: {
		"nav.library": "Biblioteca",
		"nav.viewer": "Visor y Editor",
		"nav.scanner": "Escáner",
		"nav.organizer": "Organizar",
		"nav.tools": "Herramientas PDF",
		"nav.ocrConvert": "OCR y Convertir",
		"nav.downloads": "Descargas",
		"header.language": "Idioma",
		"tools.suiteTitle": "Suite de Herramientas PDF",
		"tools.subtitle": "100% Local y Estándar ISO",
		"tools.catCore": "PDF Básico",
		"tools.catConvert": "Convertir a PDF",
		"tools.catPro": "Pro y Seguridad",
		"tools.pageNumbers": "Añadir Números de Página",
		"tools.watermark": "Añadir Marca de Agua",
		"tools.crop": "Recortar PDF",
		"tools.unlock": "Desbloquear PDF",
		"tools.repair": "Reparar PDF",
		"tools.pdfa": "PDF a PDF/A-2b",
		"tools.markdown": "PDF a Markdown",
		"tools.wordToPdf": "Word a PDF",
		"tools.excelToPdf": "Excel a PDF",
		"tools.pptToPdf": "PowerPoint a PDF",
		"tools.htmlToPdf": "HTML a PDF",
		"tools.forms": "Formularios PDF",
		"tools.compare": "Comparar PDF",
		"tools.redact": "Censura Permanente",
		"tools.run": "Ejecutar",
		"tools.processing": "Procesando localmente...",
		"tools.downloadPdf": "Descargar PDF",
		"tools.saveToLibrary": "Guardar en Biblioteca",
		"tools.savedInLibrary": "Guardado en Biblioteca",
		"tools.chooseLocalPdf": "Elegir PDF local",
		"tools.sourcePdf": "Documento PDF de origen"
	},
	fr: {
		"nav.library": "Bibliothèque",
		"nav.viewer": "Lecteur & Éditeur",
		"nav.scanner": "Scanner",
		"nav.organizer": "Organiser",
		"nav.tools": "Outils PDF",
		"nav.ocrConvert": "OCR & Convertir",
		"nav.downloads": "Téléchargements",
		"header.language": "Langue",
		"tools.suiteTitle": "Suite d’Outils PDF",
		"tools.subtitle": "100% Local & Norme ISO",
		"tools.catCore": "PDF Essentiel",
		"tools.catConvert": "Convertir en PDF",
		"tools.catPro": "Pro & Sécurité",
		"tools.pageNumbers": "Numéroter les Pages",
		"tools.watermark": "Ajouter un Filigrane",
		"tools.crop": "Rogner PDF",
		"tools.unlock": "Déverrouiller PDF",
		"tools.repair": "Réparer PDF",
		"tools.pdfa": "PDF vers PDF/A-2b",
		"tools.markdown": "PDF vers Markdown",
		"tools.wordToPdf": "Word vers PDF",
		"tools.excelToPdf": "Excel vers PDF",
		"tools.pptToPdf": "PowerPoint vers PDF",
		"tools.htmlToPdf": "HTML vers PDF",
		"tools.forms": "Formulaires PDF",
		"tools.compare": "Comparer PDF",
		"tools.redact": "Biffure Permanente",
		"tools.run": "Exécuter",
		"tools.processing": "Traitement local...",
		"tools.downloadPdf": "Télécharger PDF",
		"tools.saveToLibrary": "Enregistrer",
		"tools.savedInLibrary": "Enregistré",
		"tools.chooseLocalPdf": "Choisir un PDF local",
		"tools.sourcePdf": "Document PDF source"
	},
	de: {
		"nav.library": "Bibliothek",
		"nav.viewer": "Viewer & Editor",
		"nav.scanner": "Scanner",
		"nav.organizer": "Organisieren",
		"nav.tools": "PDF-Werkzeuge",
		"nav.ocrConvert": "OCR & Konvertieren",
		"nav.downloads": "Downloads",
		"header.language": "Sprache",
		"tools.suiteTitle": "PDF-Werkzeug-Suite",
		"tools.subtitle": "100% Lokal & ISO-Konform",
		"tools.catCore": "Basis-PDF",
		"tools.catConvert": "In PDF umwandeln",
		"tools.catPro": "Pro & Sicherheit",
		"tools.pageNumbers": "Seitenzahlen hinzufügen",
		"tools.watermark": "Wasserzeichen hinzufügen",
		"tools.crop": "PDF zuschneiden",
		"tools.unlock": "PDF entsperren",
		"tools.repair": "PDF reparieren",
		"tools.pdfa": "PDF zu PDF/A-2b",
		"tools.markdown": "PDF zu Markdown",
		"tools.wordToPdf": "Word zu PDF",
		"tools.excelToPdf": "Excel zu PDF",
		"tools.pptToPdf": "PowerPoint zu PDF",
		"tools.htmlToPdf": "HTML zu PDF",
		"tools.forms": "PDF-Formulare",
		"tools.compare": "PDF vergleichen",
		"tools.redact": "Dauerhaft schwärzen",
		"tools.run": "Ausführen",
		"tools.processing": "Lokale Verarbeitung...",
		"tools.downloadPdf": "PDF herunterladen",
		"tools.saveToLibrary": "In Bibliothek speichern",
		"tools.savedInLibrary": "Gespeichert",
		"tools.chooseLocalPdf": "Lokales PDF wählen",
		"tools.sourcePdf": "Quell-PDF-Dokument"
	},
	pt: {
		"nav.library": "Biblioteca",
		"nav.viewer": "Visualizador e Editor",
		"nav.scanner": "Scanner",
		"nav.organizer": "Organizar",
		"nav.tools": "Ferramentas PDF",
		"nav.ocrConvert": "OCR e Converter",
		"nav.downloads": "Downloads",
		"header.language": "Idioma",
		"tools.suiteTitle": "Suíte de Ferramentas PDF",
		"tools.subtitle": "100% Local e Padrão ISO",
		"tools.catCore": "PDF Essencial",
		"tools.catConvert": "Converter para PDF",
		"tools.catPro": "Pro e Segurança",
		"tools.pageNumbers": "Adicionar Números de Página",
		"tools.watermark": "Adicionar Marca d’Água",
		"tools.crop": "Recortar PDF",
		"tools.unlock": "Desbloquear PDF",
		"tools.repair": "Reparar PDF",
		"tools.forms": "Formulários PDF",
		"tools.compare": "Comparar PDF",
		"tools.redact": "Tarja Permanente",
		"tools.run": "Executar",
		"tools.downloadPdf": "Baixar PDF",
		"tools.saveToLibrary": "Salvar na Biblioteca"
	},
	ru: {
		"nav.library": "Библиотека",
		"nav.viewer": "Просмотр и Редактор",
		"nav.scanner": "Сканер",
		"nav.organizer": "Организация",
		"nav.tools": "Инструменты PDF",
		"nav.ocrConvert": "OCR и Конвертер",
		"nav.downloads": "Загрузки",
		"header.language": "Язык",
		"tools.suiteTitle": "Набор инструментов PDF",
		"tools.subtitle": "100% локально и стандарт ISO",
		"tools.catCore": "Основные PDF",
		"tools.catConvert": "Конвертировать в PDF",
		"tools.catPro": "Про и безопасность",
		"tools.pageNumbers": "Нумерация страниц",
		"tools.watermark": "Водяной знак",
		"tools.crop": "Обрезать PDF",
		"tools.unlock": "Снять защиту PDF",
		"tools.repair": "Восстановить PDF",
		"tools.pdfa": "PDF в PDF/A-2b",
		"tools.markdown": "PDF в Markdown",
		"tools.wordToPdf": "Word в PDF",
		"tools.excelToPdf": "Excel в PDF",
		"tools.pptToPdf": "PowerPoint в PDF",
		"tools.htmlToPdf": "HTML в PDF",
		"tools.forms": "PDF Формы",
		"tools.compare": "Сравнить PDF",
		"tools.redact": "Полное скрытие данных",
		"tools.run": "Выполнить",
		"tools.processing": "Локальная обработка...",
		"tools.downloadPdf": "Скачать PDF",
		"tools.saveToLibrary": "Сохранить в библиотеку"
	},
	zh: {
		"nav.library": "文档库",
		"nav.viewer": "阅读与编辑",
		"nav.scanner": "扫描仪",
		"nav.organizer": "页面整理",
		"nav.tools": "PDF 工具",
		"nav.ocrConvert": "OCR 与转换",
		"nav.downloads": "下载",
		"header.language": "语言",
		"header.searchPlaceholder": "搜索文档...",
		"tools.suiteTitle": "PDF 工具套件",
		"tools.subtitle": "100% 本地处理 · ISO 标准",
		"tools.filterPlaceholder": "筛选 14 个 PDF 工具...",
		"tools.catCore": "核心 PDF 工具",
		"tools.catConvert": "转换为 PDF",
		"tools.catPro": "专业与安全",
		"tools.pageNumbers": "添加页码",
		"tools.watermark": "添加水印",
		"tools.crop": "裁剪 PDF",
		"tools.unlock": "解锁 PDF",
		"tools.repair": "修复 PDF",
		"tools.pdfa": "PDF 转 PDF/A-2b",
		"tools.markdown": "PDF 转 Markdown",
		"tools.wordToPdf": "Word 转 PDF",
		"tools.excelToPdf": "Excel 转 PDF",
		"tools.pptToPdf": "PowerPoint 转 PDF",
		"tools.htmlToPdf": "HTML 转 PDF",
		"tools.forms": "PDF 表单",
		"tools.compare": "比较 PDF",
		"tools.redact": "永久涂黑密文",
		"tools.run": "执行",
		"tools.processing": "正在本地处理...",
		"tools.downloadPdf": "下载 PDF",
		"tools.saveToLibrary": "保存到文档库",
		"tools.savedInLibrary": "已保存到文档库",
		"tools.chooseLocalPdf": "选择本地 PDF",
		"tools.sourcePdf": "源 PDF 文档"
	},
	ja: {
		"nav.library": "ライブラリ",
		"nav.viewer": "ビューアー・編集",
		"nav.scanner": "スキャナー",
		"nav.organizer": "ページ整理",
		"nav.tools": "PDF ツール",
		"nav.ocrConvert": "OCR・変換",
		"nav.downloads": "ダウンロード",
		"header.language": "言語",
		"tools.suiteTitle": "PDF ツールスイート",
		"tools.subtitle": "100% ローカル処理・ISO準拠",
		"tools.catCore": "基本 PDF",
		"tools.catConvert": "PDF へ変換",
		"tools.catPro": "プロ・セキュリティ",
		"tools.pageNumbers": "ページ番号を追加",
		"tools.watermark": "透かしを追加",
		"tools.crop": "PDF をトリミング",
		"tools.unlock": "PDF ロック解除",
		"tools.repair": "PDF を修復",
		"tools.pdfa": "PDF → PDF/A-2b",
		"tools.markdown": "PDF → Markdown",
		"tools.wordToPdf": "Word → PDF",
		"tools.excelToPdf": "Excel → PDF",
		"tools.pptToPdf": "PowerPoint → PDF",
		"tools.htmlToPdf": "HTML → PDF",
		"tools.forms": "PDF フォーム",
		"tools.compare": "PDF を比較",
		"tools.redact": "完全墨消し",
		"tools.run": "実行",
		"tools.processing": "ローカル処理中...",
		"tools.downloadPdf": "PDF をダウンロード",
		"tools.saveToLibrary": "ライブラリに保存",
		"tools.savedInLibrary": "保存済み"
	},
	ko: {
		"nav.library": "라이브러리",
		"nav.viewer": "뷰어 및 편집기",
		"nav.scanner": "스캐너",
		"nav.organizer": "페이지 정리",
		"nav.tools": "PDF 도구",
		"nav.ocrConvert": "OCR 및 변환",
		"nav.downloads": "다운로드",
		"header.language": "언어",
		"tools.suiteTitle": "PDF 도구 모음",
		"tools.subtitle": "100% 로컬 처리 · ISO 표준",
		"tools.catCore": "핵심 PDF",
		"tools.catConvert": "PDF로 변환",
		"tools.catPro": "프로 및 보안",
		"tools.pageNumbers": "페이지 번호 추가",
		"tools.watermark": "워터마크 추가",
		"tools.crop": "PDF 자르기",
		"tools.unlock": "PDF 잠금 해제",
		"tools.repair": "PDF 복구",
		"tools.pdfa": "PDF → PDF/A-2b",
		"tools.markdown": "PDF → Markdown",
		"tools.wordToPdf": "Word → PDF",
		"tools.excelToPdf": "Excel → PDF",
		"tools.pptToPdf": "PowerPoint → PDF",
		"tools.htmlToPdf": "HTML → PDF",
		"tools.forms": "PDF 양식",
		"tools.compare": "PDF 비교",
		"tools.redact": "영구 마스킹",
		"tools.run": "실행",
		"tools.processing": "로컬 처리 중...",
		"tools.downloadPdf": "PDF 다운로드",
		"tools.saveToLibrary": "라이브러리에 저장",
		"tools.savedInLibrary": "저장됨"
	}
};
var STORAGE_KEY = "docflow-ui-lang-v1";
var VALID_CODES = new Set(UI_LANGUAGES.map((l) => l.code));
var listeners$1 = /* @__PURE__ */ new Set();
function detectInitialLang() {
	if (typeof window === "undefined") return "en";
	try {
		const saved = window.localStorage.getItem(STORAGE_KEY);
		if (saved && VALID_CODES.has(saved)) return saved;
	} catch {}
	try {
		const navLang = (navigator.language || "en").toLowerCase().split("-")[0];
		if (VALID_CODES.has(navLang)) return navLang;
	} catch {}
	return "en";
}
var currentLang = detectInitialLang();
function getUiLanguageMeta(code = currentLang) {
	return UI_LANGUAGES.find((l) => l.code === code) || UI_LANGUAGES[0];
}
function applyHtmlLangDir(code) {
	if (typeof document === "undefined") return;
	const meta = getUiLanguageMeta(code);
	document.documentElement.lang = meta.bcp47;
	document.documentElement.dir = meta.dir;
}
function seedGlossaryForLang(code) {
	if (code === "en") return;
	const dict = TRANSLATIONS[code];
	if (!dict) return;
	const pairs = [];
	for (const key of Object.keys(EN_DICT)) {
		const enVal = EN_DICT[key];
		const trVal = dict[key];
		if (enVal && trVal && trVal !== enVal) pairs.push([enVal, trVal]);
	}
	seedDomTranslationGlossary(code, pairs);
}
function initI18n() {
	currentLang = detectInitialLang();
	applyHtmlLangDir(currentLang);
	if (currentLang !== "en") {
		seedGlossaryForLang(currentLang);
		applyFullWebsiteTranslation(currentLang);
	}
}
function setUiLanguage(code) {
	if (!VALID_CODES.has(code)) return;
	currentLang = code;
	try {
		window.localStorage.setItem(STORAGE_KEY, code);
	} catch {}
	applyHtmlLangDir(code);
	if (code !== "en") seedGlossaryForLang(code);
	listeners$1.forEach((fn) => fn());
	applyFullWebsiteTranslation(code);
}
function translateKey(key, code = currentLang) {
	return TRANSLATIONS[code]?.[key] || EN_DICT[key];
}
function useI18n() {
	const [lang, setState] = (0, import_react.useState)(currentLang);
	const [isTranslating, setIsTranslating] = (0, import_react.useState)(() => isDomTranslating());
	(0, import_react.useEffect)(() => {
		const onChange = () => setState(currentLang);
		listeners$1.add(onChange);
		const unsubStatus = subscribeDomTranslationStatus(setIsTranslating);
		return () => {
			listeners$1.delete(onChange);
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
		t: (key) => translateKey(key, lang)
	};
}
// src/components/LanguageSelector.tsx
var _jsxFileName$3 = "/app/applet/src/components/LanguageSelector.tsx";
var LanguageSelector = ({ compact = false }) => {
	const { lang, meta, setLang, t, isTranslating } = useI18n();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [query, setQuery] = (0, import_react.useState)("");
	const buttonRef = (0, import_react.useRef)(null);
	const handleClose = (0, import_react.useCallback)(() => setOpen(false), []);
	const filtered = (0, import_react.useMemo)(() => {
		const q = query.trim().toLowerCase();
		if (!q) return UI_LANGUAGES;
		return UI_LANGUAGES.filter((l) => l.nativeName.toLowerCase().includes(q) || l.englishName.toLowerCase().includes(q) || l.code.toLowerCase().includes(q));
	}, [query]);
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "relative shrink-0",
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
			ref: buttonRef,
			type: "button",
			onClick: () => setOpen((v) => !v),
			"aria-haspopup": "menu",
			"aria-expanded": open,
			"aria-label": `${t("header.language")}: ${meta.nativeName}`,
			title: `${t("header.language")}: ${meta.nativeName} (${meta.englishName})`,
			className: `inline-flex items-center gap-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${compact ? "px-2 py-1.5" : "px-2.5 py-1.5"} ${lang !== "en" ? "bg-blue-50 text-blue-700 border-blue-300 hover:border-blue-400 dark:bg-blue-500/15 dark:text-blue-200 dark:border-blue-400/40" : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09] dark:hover:border-blue-400/50"}`,
			children: [
				isTranslating ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-5 h-5 shrink-0 text-blue-600 dark:text-sky-400 animate-spin" }, void 0, false, {
					fileName: _jsxFileName$3,
					lineNumber: 48,
					columnNumber: 11
				}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
					name: "globe",
					size: "sm",
					animate: false
				}, void 0, false, {
					fileName: _jsxFileName$3,
					lineNumber: 50,
					columnNumber: 11
				}, void 0),
				!compact && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
					"data-no-translate": "true",
					className: "hidden xl:inline max-w-[74px] truncate",
					children: meta.nativeName
				}, void 0, false, {
					fileName: _jsxFileName$3,
					lineNumber: 53,
					columnNumber: 11
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ChevronDown, { className: `w-3 h-3 opacity-70 transition-transform ${open ? "rotate-180" : ""}` }, void 0, false, {
					fileName: _jsxFileName$3,
					lineNumber: 57,
					columnNumber: 9
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$3,
			lineNumber: 31,
			columnNumber: 7
		}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PortalPopover, {
			open,
			anchorRef: buttonRef,
			onClose: handleClose,
			role: "menu",
			ariaLabel: "Interface language",
			className: "w-68 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl p-2 flex flex-col overflow-hidden",
			children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "px-1.5 pb-2 border-b border-slate-100 dark:border-white/[0.08] mb-1.5 space-y-1.5 shrink-0",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400",
							children: [
								t("header.language"),
								" (",
								UI_LANGUAGES.length,
								")"
							]
						}, void 0, true, {
							fileName: _jsxFileName$3,
							lineNumber: 72,
							columnNumber: 13
						}, void 0), lang !== "en" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							"data-no-3d": true,
							"data-no-translate": "true",
							onClick: () => {
								setLang("en");
								setOpen(false);
								setQuery("");
							},
							className: "text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline",
							children: "English"
						}, void 0, false, {
							fileName: _jsxFileName$3,
							lineNumber: 76,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$3,
						lineNumber: 71,
						columnNumber: 11
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
						type: "search",
						value: query,
						onChange: (e) => setQuery(e.target.value),
						placeholder: "Search language...",
						className: "w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
					}, void 0, false, {
						fileName: _jsxFileName$3,
						lineNumber: 91,
						columnNumber: 11
					}, void 0),
					isTranslating && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center gap-1.5 text-[10px] font-medium text-blue-600 dark:text-blue-300",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-3 h-3 animate-spin shrink-0" }, void 0, false, {
							fileName: _jsxFileName$3,
							lineNumber: 100,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Translating full website..." }, void 0, false, {
							fileName: _jsxFileName$3,
							lineNumber: 101,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$3,
						lineNumber: 99,
						columnNumber: 13
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$3,
				lineNumber: 70,
				columnNumber: 9
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				"data-no-translate": "true",
				className: "max-h-72 overflow-y-auto space-y-0.5 pr-0.5",
				children: [filtered.map((item) => {
					const selected = item.code === lang;
					return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						"data-no-3d": true,
						role: "menuitemradio",
						"aria-checked": selected,
						onClick: () => {
							setLang(item.code);
							setOpen(false);
							setQuery("");
						},
						className: `w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition-colors ${selected ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "block text-xs font-semibold truncate",
								children: item.nativeName
							}, void 0, false, {
								fileName: _jsxFileName$3,
								lineNumber: 130,
								columnNumber: 19
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "block text-[10px] text-slate-500 dark:text-slate-400 truncate",
								children: [item.englishName, item.dir === "rtl" ? " · RTL" : ""]
							}, void 0, true, {
								fileName: _jsxFileName$3,
								lineNumber: 131,
								columnNumber: 19
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$3,
							lineNumber: 129,
							columnNumber: 17
						}, void 0), selected && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Check, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" }, void 0, false, {
							fileName: _jsxFileName$3,
							lineNumber: 136,
							columnNumber: 30
						}, void 0)]
					}, item.code, true, {
						fileName: _jsxFileName$3,
						lineNumber: 112,
						columnNumber: 15
					}, void 0);
				}), filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "py-4 text-center text-xs text-slate-500 dark:text-slate-400",
					children: "No matching language"
				}, void 0, false, {
					fileName: _jsxFileName$3,
					lineNumber: 141,
					columnNumber: 13
				}, void 0)]
			}, void 0, true, {
				fileName: _jsxFileName$3,
				lineNumber: 105,
				columnNumber: 9
			}, void 0)]
		}, void 0, true, {
			fileName: _jsxFileName$3,
			lineNumber: 62,
			columnNumber: 7
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName$3,
		lineNumber: 30,
		columnNumber: 5
	}, void 0);
};
// \0stub:src/lib/donations.ts
var donations_exports = /* @__PURE__ */ __exportAll({ notifyDonationTaskCompleted: () => notifyDonationTaskCompleted });
function notifyDonationTaskCompleted() {}
function subscribeDonationTaskCompleted() {
	return () => {};
}
function isDonationAutoPromptMuted() {
	return true;
}
function hasDonationPromptShownInSession() {
	return true;
}
// src/lib/backgroundTasks.ts
var PREFS_STORAGE_KEY = "docflow-bg-notify-prefs-v1";
function loadPrefs() {
	if (typeof window === "undefined") return {
		desktopEnabled: true,
		soundEnabled: true
	};
	try {
		const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw);
			return {
				desktopEnabled: parsed.desktopEnabled !== false,
				soundEnabled: parsed.soundEnabled !== false
			};
		}
	} catch {}
	return {
		desktopEnabled: true,
		soundEnabled: true
	};
}
var tasks = [];
var prefs = loadPrefs();
var listeners = /* @__PURE__ */ new Set();
var navigateHandler = null;
var keepAliveWorker = null;
var keepAliveLockRelease = null;
var pendingYieldResolvers = [];
var savedOriginalTitle = null;
var titleBadgeActive = false;
function emit() {
	listeners.forEach((fn) => fn());
}
function registerTaskNavigator(fn) {
	navigateHandler = fn;
}
function getNotificationPermission() {
	if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
	return Notification.permission;
}
async function requestBrowserNotificationPermission() {
	if (typeof window === "undefined" || typeof Notification === "undefined") return "unsupported";
	if (Notification.permission === "granted") return "granted";
	try {
		const result = await new Promise((resolve) => {
			try {
				const maybePromise = Notification.requestPermission((perm) => {
					resolve(perm);
				});
				if (maybePromise && typeof maybePromise.then === "function") maybePromise.then((perm) => resolve(perm)).catch(() => resolve(Notification.permission));
			} catch {
				resolve(Notification.permission);
			}
		});
		emit();
		return result;
	} catch {
		emit();
		return Notification.permission;
	}
}
function updateNotificationPrefs(patch) {
	prefs = {
		...prefs,
		...patch
	};
	try {
		window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
	} catch {}
	emit();
}
function stopBackgroundKeepAliveIfIdle() {
	if (tasks.some((t) => t.status === "running")) return;
	if (keepAliveWorker) {
		try {
			keepAliveWorker.postMessage("stop");
			keepAliveWorker.terminate();
		} catch {}
		keepAliveWorker = null;
	}
	if (keepAliveLockRelease) {
		try {
			keepAliveLockRelease();
		} catch {}
		keepAliveLockRelease = null;
	}
	pendingYieldResolvers.splice(0, pendingYieldResolvers.length).forEach((r) => r());
}
function playCompletionChime(isError = false) {
	if (!prefs.soundEnabled || typeof window === "undefined") return;
	try {
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtx) return;
		const ctx = new AudioCtx();
		const now = ctx.currentTime;
		(isError ? [392, 311.13] : [587.33, 880]).forEach((freq, idx) => {
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.setValueAtTime(freq, now + idx * .11);
			gain.gain.setValueAtTime(1e-4, now + idx * .11);
			gain.gain.exponentialRampToValueAtTime(.08, now + idx * .11 + .02);
			gain.gain.exponentialRampToValueAtTime(1e-4, now + idx * .11 + .24);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(now + idx * .11);
			osc.stop(now + idx * .11 + .26);
		});
		setTimeout(() => {
			ctx.close().catch(() => {});
		}, 650);
	} catch {}
}
var visibilityListenerBound = false;
function ensureVisibilityListener() {
	if (visibilityListenerBound || typeof document === "undefined") return;
	visibilityListenerBound = true;
	document.addEventListener("visibilitychange", () => {
		if (!document.hidden && titleBadgeActive && savedOriginalTitle) {
			document.title = savedOriginalTitle;
			titleBadgeActive = false;
			savedOriginalTitle = null;
		}
	});
}
async function dispatchBrowserNotification(title, body, section, forceEvenIfVisible = false) {
	if (!prefs.desktopEnabled || typeof window === "undefined" || typeof Notification === "undefined") return;
	if (Notification.permission !== "granted") return;
	if (!(typeof document !== "undefined" && document.hidden) && !forceEvenIfVisible) return;
	const icon = "/pwa-192x192.png";
	const tag = `123pdfworld-task-${Date.now()}`;
	try {
		if ("serviceWorker" in navigator) {
			const reg = await navigator.serviceWorker.getRegistration();
			if (reg?.showNotification) {
				await reg.showNotification(title, {
					body,
					icon,
					badge: icon,
					tag
				});
				return;
			}
		}
	} catch {}
	try {
		const n = new Notification(title, {
			body,
			icon,
			tag
		});
		n.onclick = () => {
			try {
				window.focus();
			} catch {}
			if (section && navigateHandler) navigateHandler(section);
			n.close();
		};
	} catch {}
}
function sendTestNotification() {
	playCompletionChime(false);
	return dispatchBrowserNotification("123PDFWORLD Notifications Ready", "You will be notified automatically whenever OCR, conversions, or PDF exports finish in the background.", void 0, true);
}
function dismissBackgroundTask(id) {
	tasks = tasks.filter((t) => t.id !== id);
	stopBackgroundKeepAliveIfIdle();
	emit();
}
function clearCompletedBackgroundTasks() {
	tasks = tasks.filter((t) => t.status === "running");
	emit();
}
function useBackgroundTasks() {
	const [, setTick] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		ensureVisibilityListener();
		const onChange = () => setTick((n) => n + 1);
		listeners.add(onChange);
		return () => {
			listeners.delete(onChange);
		};
	}, []);
	const runningCount = tasks.filter((t) => t.status === "running").length;
	const completedCount = tasks.filter((t) => t.status !== "running").length;
	return {
		tasks,
		runningCount,
		completedCount,
		prefs,
		permission: getNotificationPermission()
	};
}
// src/components/BackgroundTaskDock.tsx
var _jsxFileName$2 = "/app/applet/src/components/BackgroundTaskDock.tsx";
var BackgroundTaskHeaderButton = ({ onNavigateSection, onShowToast }) => {
	const { tasks, runningCount, completedCount, prefs, permission } = useBackgroundTasks();
	const [open, setOpen] = (0, import_react.useState)(false);
	const buttonRef = (0, import_react.useRef)(null);
	const handleClose = (0, import_react.useCallback)(() => setOpen(false), []);
	const handleToggleDesktopNotifications = async () => {
		if (permission === "unsupported") {
			updateNotificationPrefs({ soundEnabled: true });
			onShowToast?.("Desktop push notifications are unsupported here — in-app alerts & completion chime are active.");
			return;
		}
		if (permission === "denied") {
			updateNotificationPrefs({ soundEnabled: true });
			onShowToast?.("Browser blocked desktop alerts for this site (or embedded frame). In-app alerts & chime are active — allow notifications in site settings for tab alerts.");
			return;
		}
		if (permission !== "granted") {
			const nextPerm = await requestBrowserNotificationPermission();
			if (nextPerm === "granted") {
				updateNotificationPrefs({
					desktopEnabled: true,
					soundEnabled: true
				});
				onShowToast?.("Completion notifications enabled — work continues even if you switch tabs.");
				sendTestNotification();
			} else if (nextPerm === "denied") {
				updateNotificationPrefs({ soundEnabled: true });
				onShowToast?.("Browser blocked desktop alerts here — in-app alerts & chime remain active.");
			} else onShowToast?.("Notification permission was dismissed. Click Allow again anytime.");
			return;
		}
		const nextEnabled = !prefs.desktopEnabled;
		updateNotificationPrefs({ desktopEnabled: nextEnabled });
		onShowToast?.(nextEnabled ? "Desktop completion notifications enabled." : "Desktop completion notifications paused.");
	};
	const notificationsActive = permission === "granted" && prefs.desktopEnabled;
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "relative shrink-0",
		children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
			ref: buttonRef,
			type: "button",
			onClick: () => setOpen((v) => !v),
			"aria-haspopup": "dialog",
			"aria-expanded": open,
			"aria-label": "Background tasks and completion notifications",
			title: runningCount > 0 ? `${runningCount} background task${runningCount > 1 ? "s" : ""} running` : notificationsActive ? "Background processing & completion notifications enabled" : "Enable notifications when background PDF work finishes",
			className: `relative inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${runningCount > 0 ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/40" : notificationsActive ? "bg-amber-50/80 text-amber-800 border-amber-200 hover:border-amber-400 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-400/30" : "bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09]"}`,
			children: [
				runningCount > 0 ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin shrink-0" }, void 0, false, {
					fileName: _jsxFileName$2,
					lineNumber: 100,
					columnNumber: 11
				}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
					name: notificationsActive ? "bell" : "bell-off",
					size: "sm",
					animate: notificationsActive
				}, void 0, false, {
					fileName: _jsxFileName$2,
					lineNumber: 102,
					columnNumber: 11
				}, void 0),
				runningCount > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
					className: "font-mono text-[11px] tabular-nums",
					children: runningCount
				}, void 0, false, {
					fileName: _jsxFileName$2,
					lineNumber: 109,
					columnNumber: 11
				}, void 0),
				runningCount === 0 && completedCount > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
					className: "font-mono text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-600 text-white tabular-nums",
					children: completedCount
				}, void 0, false, {
					fileName: _jsxFileName$2,
					lineNumber: 112,
					columnNumber: 11
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$2,
			lineNumber: 77,
			columnNumber: 7
		}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PortalPopover, {
			open,
			anchorRef: buttonRef,
			onClose: handleClose,
			role: "dialog",
			ariaLabel: "Background Tasks & Notifications",
			className: "w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl overflow-hidden text-left flex flex-col",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "px-4 py-3 border-b border-slate-100 dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
						className: "font-display text-xs font-bold text-slate-900 dark:text-white",
						children: "Background Processing & Alerts"
					}, void 0, false, {
						fileName: _jsxFileName$2,
						lineNumber: 128,
						columnNumber: 13
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
						className: "text-[11px] text-slate-500 dark:text-slate-400",
						children: "Tasks keep running even when you switch tabs"
					}, void 0, false, {
						fileName: _jsxFileName$2,
						lineNumber: 131,
						columnNumber: 13
					}, void 0)] }, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 127,
						columnNumber: 11
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						"data-no-3d": true,
						onClick: () => setOpen(false),
						"aria-label": "Close notifications panel",
						className: "p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white",
						children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 142,
							columnNumber: 13
						}, void 0)
					}, void 0, false, {
						fileName: _jsxFileName$2,
						lineNumber: 135,
						columnNumber: 11
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$2,
					lineNumber: 126,
					columnNumber: 9
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "p-3 border-b border-slate-100 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#0b1120]/50 space-y-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "text-xs font-semibold text-slate-800 dark:text-slate-100",
								children: "Browser Completion Alerts"
							}, void 0, false, {
								fileName: _jsxFileName$2,
								lineNumber: 149,
								columnNumber: 15
							}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "text-[11px] text-slate-500 dark:text-slate-400",
								children: permission === "denied" ? "Blocked in browser settings (in-app chime active)" : permission === "unsupported" ? "In-app alerts & chime active" : notificationsActive ? "Notify me when OCR, exports & saves finish" : "Click Allow to get notified in other tabs"
							}, void 0, false, {
								fileName: _jsxFileName$2,
								lineNumber: 152,
								columnNumber: 15
							}, void 0)]
						}, void 0, true, {
							fileName: _jsxFileName$2,
							lineNumber: 148,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							"data-no-3d": true,
							onClick: () => void handleToggleDesktopNotifications(),
							className: `px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${notificationsActive ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-blue-600 text-white hover:bg-blue-700"}`,
							children: notificationsActive ? "Enabled" : permission === "granted" ? "Enable" : "Allow"
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 162,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 147,
						columnNumber: 11
					}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center justify-between gap-2 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							"data-no-3d": true,
							onClick: () => updateNotificationPrefs({ soundEnabled: !prefs.soundEnabled }),
							className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-blue-400",
							children: [
								prefs.soundEnabled ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Volume2, { className: "w-3.5 h-3.5 text-blue-600 dark:text-blue-400" }, void 0, false, {
									fileName: _jsxFileName$2,
									lineNumber: 184,
									columnNumber: 17
								}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(VolumeX, { className: "w-3.5 h-3.5 text-slate-400" }, void 0, false, {
									fileName: _jsxFileName$2,
									lineNumber: 186,
									columnNumber: 17
								}, void 0),
								"Chime: ",
								prefs.soundEnabled ? "On" : "Off"
							]
						}, void 0, true, {
							fileName: _jsxFileName$2,
							lineNumber: 177,
							columnNumber: 13
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							"data-no-3d": true,
							onClick: () => {
								sendTestNotification();
								onShowToast?.(notificationsActive ? "Test alert sent!" : "Completion chime played! Click Allow for browser push alerts.");
							},
							className: "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10",
							children: "Send Test Alert"
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 191,
							columnNumber: 13
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 176,
						columnNumber: 11
					}, void 0)]
				}, void 0, true, {
					fileName: _jsxFileName$2,
					lineNumber: 146,
					columnNumber: 9
				}, void 0),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "max-h-64 overflow-y-auto p-3 space-y-2",
					children: tasks.length === 0 ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "py-5 text-center space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
							className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
							children: "No recent background tasks"
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 212,
							columnNumber: 15
						}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
							className: "text-[11px] text-slate-500 dark:text-slate-400",
							children: "Start OCR, Office conversion, compression, or scanning and feel free to switch tabs."
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 215,
							columnNumber: 15
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 211,
						columnNumber: 13
					}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center justify-between px-0.5 pb-1",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400",
							children: [
								"Activity (",
								tasks.length,
								")"
							]
						}, void 0, true, {
							fileName: _jsxFileName$2,
							lineNumber: 222,
							columnNumber: 17
						}, void 0), completedCount > 0 && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							"data-no-3d": true,
							onClick: clearCompletedBackgroundTasks,
							className: "inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Trash2, { className: "w-3 h-3" }, void 0, false, {
								fileName: _jsxFileName$2,
								lineNumber: 232,
								columnNumber: 21
							}, void 0), "Clear finished"]
						}, void 0, true, {
							fileName: _jsxFileName$2,
							lineNumber: 226,
							columnNumber: 19
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 221,
						columnNumber: 15
					}, void 0), tasks.map((task) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "rounded-xl p-2.5 bg-slate-50 dark:bg-[#0b1120]/70 border border-slate-200/80 dark:border-white/[0.08] space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-start gap-2 min-w-0",
									children: [task.status === "running" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin shrink-0 mt-0.5" }, void 0, false, {
										fileName: _jsxFileName$2,
										lineNumber: 246,
										columnNumber: 25
									}, void 0) : task.status === "done" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CircleCheck, { className: "w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" }, void 0, false, {
										fileName: _jsxFileName$2,
										lineNumber: 248,
										columnNumber: 25
									}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CircleAlert, { className: "w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" }, void 0, false, {
										fileName: _jsxFileName$2,
										lineNumber: 250,
										columnNumber: 25
									}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "text-xs font-semibold text-slate-900 dark:text-slate-100 truncate",
											children: task.title
										}, void 0, false, {
											fileName: _jsxFileName$2,
											lineNumber: 253,
											columnNumber: 25
										}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
											className: "text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2",
											children: task.detail
										}, void 0, false, {
											fileName: _jsxFileName$2,
											lineNumber: 256,
											columnNumber: 25
										}, void 0)]
									}, void 0, true, {
										fileName: _jsxFileName$2,
										lineNumber: 252,
										columnNumber: 23
									}, void 0)]
								}, void 0, true, {
									fileName: _jsxFileName$2,
									lineNumber: 244,
									columnNumber: 21
								}, void 0), task.status !== "running" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									"data-no-3d": true,
									onClick: () => dismissBackgroundTask(task.id),
									"aria-label": `Dismiss ${task.title}`,
									className: "p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-3.5 h-3.5" }, void 0, false, {
										fileName: _jsxFileName$2,
										lineNumber: 269,
										columnNumber: 25
									}, void 0)
								}, void 0, false, {
									fileName: _jsxFileName$2,
									lineNumber: 262,
									columnNumber: 23
								}, void 0)]
							}, void 0, true, {
								fileName: _jsxFileName$2,
								lineNumber: 243,
								columnNumber: 19
							}, void 0),
							task.status === "running" && typeof task.progress === "number" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden",
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "h-full bg-blue-600 dark:bg-blue-400 transition-all duration-200",
									style: { width: `${task.progress}%` }
								}, void 0, false, {
									fileName: _jsxFileName$2,
									lineNumber: 276,
									columnNumber: 23
								}, void 0)
							}, void 0, false, {
								fileName: _jsxFileName$2,
								lineNumber: 275,
								columnNumber: 21
							}, void 0),
							task.section && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex justify-end",
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									"data-no-3d": true,
									onClick: () => {
										onNavigateSection(task.section);
										setOpen(false);
									},
									className: "text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline",
									children: "Open workspace →"
								}, void 0, false, {
									fileName: _jsxFileName$2,
									lineNumber: 285,
									columnNumber: 23
								}, void 0)
							}, void 0, false, {
								fileName: _jsxFileName$2,
								lineNumber: 284,
								columnNumber: 21
							}, void 0)
						]
					}, task.id, true, {
						fileName: _jsxFileName$2,
						lineNumber: 239,
						columnNumber: 17
					}, void 0))] }, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 220,
						columnNumber: 13
					}, void 0)
				}, void 0, false, {
					fileName: _jsxFileName$2,
					lineNumber: 209,
					columnNumber: 9
				}, void 0)
			]
		}, void 0, true, {
			fileName: _jsxFileName$2,
			lineNumber: 118,
			columnNumber: 7
		}, void 0)]
	}, void 0, true, {
		fileName: _jsxFileName$2,
		lineNumber: 76,
		columnNumber: 5
	}, void 0);
};
/**
* Compact floating progress card shown ONLY when a task is actively running in another tab
* or when a background job just finished while the user was in a different workspace tab.
*/
var BackgroundTaskFloatingDock = ({ activeSection, onNavigateSection }) => {
	const { tasks } = useBackgroundTasks();
	const visibleTasks = tasks.filter((t) => t.status === "running" || t.status === "done" && t.finishedAt && Date.now() - t.finishedAt < 12e3 && t.section && t.section !== activeSection);
	if (visibleTasks.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		"aria-live": "polite",
		className: "fixed bottom-16 lg:bottom-5 left-4 z-40 flex flex-col gap-2 max-w-xs sm:max-w-sm w-[calc(100vw-2rem)] pointer-events-none",
		children: visibleTasks.slice(0, 2).map((task) => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
			className: "pointer-events-auto rounded-2xl bg-white/95 dark:bg-[#111c34]/95 backdrop-blur-md border border-slate-200 dark:border-blue-500/35 shadow-xl p-3 flex items-start gap-2.5",
			children: [task.status === "running" ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LoaderCircle, { className: "w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin shrink-0 mt-0.5" }, void 0, false, {
				fileName: _jsxFileName$2,
				lineNumber: 341,
				columnNumber: 13
			}, void 0) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CircleCheck, { className: "w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" }, void 0, false, {
				fileName: _jsxFileName$2,
				lineNumber: 343,
				columnNumber: 13
			}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "min-w-0 flex-1 space-y-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "text-xs font-bold text-slate-900 dark:text-white truncate",
							children: task.title
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 347,
							columnNumber: 15
						}, void 0), task.status !== "running" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							"data-no-3d": true,
							onClick: () => dismissBackgroundTask(task.id),
							"aria-label": "Dismiss notification",
							className: "text-slate-400 hover:text-slate-700 dark:hover:text-white",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-3.5 h-3.5" }, void 0, false, {
								fileName: _jsxFileName$2,
								lineNumber: 358,
								columnNumber: 19
							}, void 0)
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 351,
							columnNumber: 17
						}, void 0)]
					}, void 0, true, {
						fileName: _jsxFileName$2,
						lineNumber: 346,
						columnNumber: 13
					}, void 0),
					/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
						className: "text-[11px] text-slate-600 dark:text-slate-300 line-clamp-1",
						children: task.detail
					}, void 0, false, {
						fileName: _jsxFileName$2,
						lineNumber: 362,
						columnNumber: 13
					}, void 0),
					task.status === "running" && typeof task.progress === "number" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "h-full bg-blue-600 dark:bg-blue-400 transition-all duration-200",
							style: { width: `${task.progress}%` }
						}, void 0, false, {
							fileName: _jsxFileName$2,
							lineNumber: 367,
							columnNumber: 17
						}, void 0)
					}, void 0, false, {
						fileName: _jsxFileName$2,
						lineNumber: 366,
						columnNumber: 15
					}, void 0),
					task.section && task.section !== activeSection && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: () => onNavigateSection(task.section),
						className: "text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline",
						children: "Switch to tool →"
					}, void 0, false, {
						fileName: _jsxFileName$2,
						lineNumber: 374,
						columnNumber: 15
					}, void 0)
				]
			}, void 0, true, {
				fileName: _jsxFileName$2,
				lineNumber: 345,
				columnNumber: 11
			}, void 0)]
		}, task.id, true, {
			fileName: _jsxFileName$2,
			lineNumber: 336,
			columnNumber: 9
		}, void 0))
	}, void 0, false, {
		fileName: _jsxFileName$2,
		lineNumber: 331,
		columnNumber: 5
	}, void 0);
};
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep, importerUrl) {
	return new URL(dep, importerUrl).href;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// src/App.tsx
var _jsxFileName$1 = "/app/applet/src/App.tsx";
var PdfViewerEditor = (0, import_react.lazy)(() => __vitePreload(() => import("./PdfViewerEditor-3NiLscPe.js").then((m) => ({ default: m.PdfViewerEditor })), __vite__mapDeps([0,1,2,3,4,5]), import.meta.url));
var PhotoScanner = (0, import_react.lazy)(() => __vitePreload(() => import("./PhotoScanner-8GPo1kBv.js").then((m) => ({ default: m.PhotoScanner })), [], import.meta.url));
var PdfOrganizer = (0, import_react.lazy)(() => __vitePreload(() => import("./PdfOrganizer-BD0w0Xg0.js").then((m) => ({ default: m.PdfOrganizer })), [], import.meta.url));
var PdfToolsSuite = (0, import_react.lazy)(() => __vitePreload(() => import("./PdfToolsSuite-BuFvIlnz.js").then((m) => ({ default: m.PdfToolsSuite })), [], import.meta.url));
var AiStudio = (0, import_react.lazy)(() => __vitePreload(() => import("./AiStudio-DZvYTnCh.js").then((m) => ({ default: m.AiStudio })), [], import.meta.url));
var DeviceSyncModal = (0, import_react.lazy)(() => __vitePreload(() => import("./DeviceSyncModal-BRuhGATB.js").then((m) => ({ default: m.DeviceSyncModal })), [], import.meta.url));
var LegalPage = (0, import_react.lazy)(() => __vitePreload(() => import("./LegalPages-F9lzEr6g.js").then((m) => ({ default: m.LegalPage })), __vite__mapDeps([6,1,2,3]), import.meta.url));
var AdminTrafficModal = (0, import_react.lazy)(() => __vitePreload(() => import("./AdminTrafficModal-DlC5nKQy.js").then((m) => ({ default: m.AdminTrafficModal })), [], import.meta.url));
var DownloadsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./DownloadsPage-BDXDlXQX.js").then((m) => ({ default: m.DownloadsPage })), [], import.meta.url));
var SupportDonateModal = (0, import_react.lazy)(() => __vitePreload(() => import("./SupportDonateModal-vv3h_ilz.js").then((m) => ({ default: m.SupportDonateModal })), [], import.meta.url));
var DemoVideoModal = (0, import_react.lazy)(() => __vitePreload(() => import("./DemoVideoModal-BdO3U0lx.js").then((m) => ({ default: m.DemoVideoModal })), [], import.meta.url));
var ToolFallback = () => /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
	className: "flex-1 flex flex-col items-center justify-center gap-3 p-8 bg-slate-50 dark:bg-[#0b1120]",
	children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { className: "w-9 h-9 rounded-full border-2 border-blue-200 dark:border-blue-900 border-t-blue-600 animate-spin" }, void 0, false, {
		fileName: _jsxFileName$1,
		lineNumber: 158,
		columnNumber: 5
	}, void 0), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
		className: "text-xs font-medium text-slate-600 dark:text-slate-300",
		children: "Loading PDF workspace tool..."
	}, void 0, false, {
		fileName: _jsxFileName$1,
		lineNumber: 159,
		columnNumber: 5
	}, void 0)]
}, void 0, true, {
	fileName: _jsxFileName$1,
	lineNumber: 157,
	columnNumber: 3
}, void 0);
var OWNER_EMAIL = "sreenu8389@gmail.com";
function makeSafeId(prefix) {
	return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
function parseLegalRoute(pathname) {
	const p = pathname.replace(/\/+$/, "").toLowerCase();
	if (p === "/privacy-policy" || p === "/privacy") return "privacy-policy";
	if (p === "/terms-and-conditions" || p === "/terms") return "terms-and-conditions";
	if (p === "/support" || p === "/help") return "support";
	if (p === "/about" || p === "/developer" || p === "/team" || p === "/founders") return "about";
	return null;
}
function isReaderUrl(loc) {
	if (loc.pathname.replace(/\/+$/, "") === "/reader") return true;
	return new URLSearchParams(loc.search).get("mode") === "reader";
}
function parseDriveFileIdFromUrl(loc) {
	const params = new URLSearchParams(loc.search);
	const directId = params.get("driveFileId")?.trim();
	if (directId) return directId;
	const rawState = params.get("state")?.trim();
	if (rawState) try {
		const parsed = JSON.parse(rawState);
		const firstId = Array.isArray(parsed.ids) ? parsed.ids.find((v) => typeof v === "string" && v.trim().length > 0) : Array.isArray(parsed.exportIds) ? parsed.exportIds.find((v) => typeof v === "string" && v.trim().length > 0) : void 0;
		if (firstId) return firstId.trim();
	} catch {}
	return null;
}
function DocFlowShell() {
	const [legalPage, setLegalPage] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return null;
		return parseLegalRoute(window.location.pathname);
	});
	const [readerMode, setReaderMode] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return false;
		if (getDocFlowNative()?.isNativeDesktop) return true;
		return isReaderUrl(window.location);
	});
	const [pendingDriveFileId, setPendingDriveFileId] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return null;
		return parseDriveFileIdFromUrl(window.location);
	});
	const [uploadingReaderToDrive, setUploadingReaderToDrive] = (0, import_react.useState)(false);
	const [isReadingAloudActive, setIsReadingAloudActive] = (0, import_react.useState)(false);
	const [formsFocusMode, setFormsFocusMode] = (0, import_react.useState)(false);
	const [driveHandoffInfo, setDriveHandoffInfo] = (0, import_react.useState)(null);
	const readerWebHandoffTriggerRef = (0, import_react.useRef)(null);
	const [section, setSection] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return "library";
		return parseSectionRoute(window.location.pathname);
	});
	const [activeFeatureSlug, setActiveFeatureSlug] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return null;
		return findFeaturePageByPath(window.location.pathname)?.slug || null;
	});
	const [activeToolId, setActiveToolId] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return void 0;
		return findFeaturePageByPath(window.location.pathname)?.toolId;
	});
	const activeFeaturePage = activeFeatureSlug ? FEATURE_PAGES_BY_SLUG[activeFeatureSlug] || null : null;
	const [visitedSections, setVisitedSections] = (0, import_react.useState)(() => {
		const initial = typeof window === "undefined" ? "library" : parseSectionRoute(window.location.pathname);
		return {
			library: true,
			viewer: initial === "viewer",
			scanner: initial === "scanner",
			organizer: initial === "organizer",
			tools: initial === "tools",
			"ai-studio": initial === "ai-studio",
			downloads: initial === "downloads"
		};
	});
	const [globalDragActive, setGlobalDragActive] = (0, import_react.useState)(false);
	const globalDragDepthRef = (0, import_react.useRef)(0);
	const [user, setUser] = (0, import_react.useState)(null);
	const [driveAccessToken, setDriveAccessToken] = (0, import_react.useState)(null);
	const [authReady, setAuthReady] = (0, import_react.useState)(false);
	const [signingIn, setSigningIn] = (0, import_react.useState)(false);
	const [restoringDrive, setRestoringDrive] = (0, import_react.useState)(false);
	const [keepLoggedIn, setKeepLoggedIn] = (0, import_react.useState)(() => getKeepLoggedInPreference());
	const [showDriveConnectModal, setShowDriveConnectModal] = (0, import_react.useState)(false);
	const [aiStudioMode, setAiStudioMode] = (0, import_react.useState)("ocr-office");
	const [isOnline, setIsOnline] = (0, import_react.useState)(typeof navigator !== "undefined" ? navigator.onLine : true);
	const [syncing, setSyncing] = (0, import_react.useState)(false);
	const [hasPendingMetadataSync, setHasPendingMetadataSync] = (0, import_react.useState)(false);
	const [driveFolderId, setDriveFolderId] = (0, import_react.useState)(null);
	const [workspaceFileId, setWorkspaceFileId] = (0, import_react.useState)(null);
	const [documents, setDocuments] = (0, import_react.useState)([]);
	const [folders, setFolders] = (0, import_react.useState)([]);
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [activeDoc, setActiveDoc] = (0, import_react.useState)(null);
	const [activeBytes, setActiveBytes] = (0, import_react.useState)(null);
	const [activeAnnotations, setActiveAnnotations] = (0, import_react.useState)([]);
	const [nativeFilePaths, setNativeFilePaths] = (0, import_react.useState)({});
	const [pendingScanFiles, setPendingScanFiles] = (0, import_react.useState)(void 0);
	const [devices, setDevices] = (0, import_react.useState)([]);
	const [showSyncModal, setShowSyncModal] = (0, import_react.useState)(false);
	const [showTrafficModal, setShowTrafficModal] = (0, import_react.useState)(false);
	const [showDonateModal, setShowDonateModal] = (0, import_react.useState)(false);
	const [showDemoModal, setShowDemoModal] = (0, import_react.useState)(false);
	const [donatePromptReason, setDonatePromptReason] = (0, import_react.useState)("manual");
	const [donateTaskLabel, setDonateTaskLabel] = (0, import_react.useState)(null);
	const showDonateModalRef = (0, import_react.useRef)(false);
	const otherModalOpenRef = (0, import_react.useRef)(false);
	const openManualDonateModal = (0, import_react.useCallback)(() => {
		setDonatePromptReason("manual");
		setDonateTaskLabel(null);
		setShowDonateModal(true);
	}, []);
	const [sidebarCollapsed, setSidebarCollapsed] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return true;
		try {
			const stored = window.localStorage.getItem("docflow-sidebar-collapsed");
			return stored === null ? true : stored === "1";
		} catch {
			return true;
		}
	});
	const toggleSidebarCollapsed = (0, import_react.useCallback)(() => {
		setSidebarCollapsed((prev) => {
			const next = !prev;
			try {
				window.localStorage.setItem("docflow-sidebar-collapsed", next ? "1" : "0");
			} catch {}
			return next;
		});
	}, []);
	const [toast, setToast] = (0, import_react.useState)("");
	const [pendingConfirm, setPendingConfirm] = (0, import_react.useState)(null);
	const currentDeviceId = getWebDeviceId();
	const searchInputRef = (0, import_react.useRef)(null);
	const globalOpenInputRef = (0, import_react.useRef)(null);
	const driveConnected = Boolean(user && driveAccessToken);
	const driveFolderUrl = driveConnected ? getDriveFolderUrl(driveFolderId) : null;
	const isOwner = Boolean(user?.email && user.email.toLowerCase() === OWNER_EMAIL);
	const nativePolicy = getDocFlowNative()?.policy;
	const isAirGapDesktop = Boolean(nativePolicy?.airGapMode || nativePolicy?.disableWebHandoff);
	(0, import_react.useEffect)(() => {
		if (isOnline && !isAirGapDesktop);
	}, [isOnline, isAirGapDesktop]);
	const { t, lang: uiLang } = useI18n();
	usePageSeo(section, legalPage, readerMode, activeDoc?.title || null, activeFeaturePage);
	(0, import_react.useEffect)(() => {
		if (uiLang === "en") return;
		const id = window.requestAnimationFrame(() => {
			refreshFullWebsiteTranslation();
		});
		return () => window.cancelAnimationFrame(id);
	}, [
		section,
		legalPage,
		readerMode,
		uiLang
	]);
	const navigateSection = (0, import_react.useCallback)((nextSection) => {
		setLegalPage(null);
		setReaderMode(false);
		setActiveFeatureSlug(null);
		setSection(nextSection);
		setVisitedSections((prev) => prev[nextSection] ? prev : {
			...prev,
			[nextSection]: true
		});
		if (typeof window !== "undefined") {
			const nextPath = sectionToPath(nextSection);
			if (window.location.pathname !== nextPath || window.location.search) window.history.pushState({}, "", nextPath);
		}
	}, []);
	const navigateFeature = (0, import_react.useCallback)((slug) => {
		const feat = FEATURE_PAGES_BY_SLUG[slug.toLowerCase()];
		if (!feat) return;
		setLegalPage(null);
		setReaderMode(false);
		setActiveFeatureSlug(feat.slug);
		if (feat.toolId) setActiveToolId(feat.toolId);
		setSection(feat.section);
		setVisitedSections((prev) => prev[feat.section] ? prev : {
			...prev,
			[feat.section]: true
		});
		if (typeof window !== "undefined") {
			if (window.location.pathname !== feat.path || window.location.search) window.history.pushState({}, "", feat.path);
			window.scrollTo({
				top: 0,
				behavior: "auto"
			});
		}
	}, []);
	const handleSelectedToolChange = (0, import_react.useCallback)((toolId) => {
		setActiveToolId(toolId);
		const feat = FEATURE_PAGE_BY_TOOL_ID[toolId];
		if (feat) {
			setActiveFeatureSlug(feat.slug);
			if (typeof window !== "undefined" && window.location.pathname !== feat.path) window.history.pushState({}, "", feat.path);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		setVisitedSections((prev) => prev[section] ? prev : {
			...prev,
			[section]: true
		});
	}, [section]);
	(0, import_react.useEffect)(() => {
		registerTaskNavigator(navigateSection);
		return () => registerTaskNavigator(null);
	}, [navigateSection]);
	(0, import_react.useEffect)(() => {
		showDonateModalRef.current = showDonateModal;
	}, [showDonateModal]);
	(0, import_react.useEffect)(() => {
		otherModalOpenRef.current = Boolean(showSyncModal || showTrafficModal || showDriveConnectModal || pendingConfirm);
	}, [
		showSyncModal,
		showTrafficModal,
		showDriveConnectModal,
		pendingConfirm
	]);
	(0, import_react.useEffect)(() => {
		if (isAirGapDesktop) return;
		let timerId = null;
		const unsubscribe = subscribeDonationTaskCompleted((label) => {
			if (showDonateModalRef.current || otherModalOpenRef.current || isDonationAutoPromptMuted() || hasDonationPromptShownInSession("task")) return;
			if (timerId !== null) window.clearTimeout(timerId);
			timerId = window.setTimeout(() => {
				timerId = null;
				if (showDonateModalRef.current || otherModalOpenRef.current || isDonationAutoPromptMuted() || hasDonationPromptShownInSession("task")) return;
				setDonatePromptReason("task-complete");
				setDonateTaskLabel(label || null);
				setShowDonateModal(true);
			}, 900);
		});
		return () => {
			unsubscribe();
			if (timerId !== null) window.clearTimeout(timerId);
		};
	}, [isAirGapDesktop]);
	(0, import_react.useEffect)(() => {
		if (isAirGapDesktop || typeof document === "undefined" || typeof window === "undefined") return;
		const mountedAt = Date.now();
		let hasMovedInside = false;
		const onPointerMove = (e) => {
			if (e.clientY > 40) hasMovedInside = true;
		};
		const triggerExitIntent = (clientY) => {
			if (!hasMovedInside) return;
			if (Date.now() - mountedAt < 3e3) return;
			if (clientY > 16) return;
			if (showDonateModalRef.current || otherModalOpenRef.current || isDonationAutoPromptMuted() || hasDonationPromptShownInSession("exit")) return;
			setDonatePromptReason("exit-intent");
			setDonateTaskLabel(null);
			setShowDonateModal(true);
		};
		const onMouseLeave = (e) => {
			triggerExitIntent(e.clientY);
		};
		const onMouseOut = (e) => {
			if (!(e.relatedTarget || e.toElement)) triggerExitIntent(e.clientY);
		};
		window.addEventListener("mousemove", onPointerMove, { passive: true });
		document.addEventListener("mouseleave", onMouseLeave);
		window.addEventListener("mouseout", onMouseOut);
		return () => {
			window.removeEventListener("mousemove", onPointerMove);
			document.removeEventListener("mouseleave", onMouseLeave);
			window.removeEventListener("mouseout", onMouseOut);
		};
	}, [isAirGapDesktop]);
	const enterReaderMode = (0, import_react.useCallback)(() => {
		setLegalPage(null);
		setReaderMode(true);
		if (typeof window !== "undefined") {
			const target = "/?mode=reader";
			if (`${window.location.pathname}${window.location.search}` !== target) window.history.pushState({}, "", target);
		}
	}, []);
	const exitReaderModeToStudio = (0, import_react.useCallback)((targetSection) => {
		const native = getDocFlowNative();
		if (native) {
			if (native.policy?.airGapMode || native.policy?.disableExternalLinks) return;
			native.openExternal("https://123pdfworld.com/");
			return;
		}
		setReaderMode(false);
		navigateSection(targetSection || (activeDoc ? "viewer" : "library"));
	}, [activeDoc, navigateSection]);
	(0, import_react.useEffect)(() => {
		const native = getDocFlowNative();
		if (!native?.onMenuAction) return;
		return native.onMenuAction((action) => {
			if (action === "open-web-editor" && !readerWebHandoffTriggerRef.current) {
				if (native.policy?.airGapMode || native.policy?.disableExternalLinks) return;
				native.openExternal("https://123pdfworld.com/");
			}
		});
	}, []);
	const navigateLegal = (0, import_react.useCallback)((target) => {
		setLegalPage(target);
		if (typeof window !== "undefined") {
			const nextUrl = target === "privacy-policy" ? "/privacy" : target === "terms-and-conditions" ? "/terms" : target === "support" ? "/support" : target === "about" ? "/about" : sectionToPath(section);
			if (window.location.pathname !== nextUrl) window.history.pushState({}, "", nextUrl);
			window.scrollTo({
				top: 0,
				behavior: "auto"
			});
		}
	}, [section]);
	(0, import_react.useEffect)(() => {
		const onPopState = () => {
			const nextLegal = parseLegalRoute(window.location.pathname);
			setLegalPage(nextLegal);
			setReaderMode(isReaderUrl(window.location));
			if (!nextLegal) {
				const feat = findFeaturePageByPath(window.location.pathname);
				setActiveFeatureSlug(feat?.slug || null);
				if (feat?.toolId) setActiveToolId(feat.toolId);
				setSection(parseSectionRoute(window.location.pathname));
			}
		};
		window.addEventListener("popstate", onPopState);
		return () => window.removeEventListener("popstate", onPopState);
	}, []);
	const showToast = (0, import_react.useCallback)((msg) => {
		setToast(msg);
		setTimeout(() => setToast(""), 3500);
	}, []);
	const requestConfirmation = (0, import_react.useCallback)((request) => {
		return new Promise((resolve) => {
			setPendingConfirm({
				request,
				resolve
			});
		});
	}, []);
	const resolveConfirmation = (confirmed) => {
		setPendingConfirm((prev) => {
			if (prev) prev.resolve(confirmed);
			return null;
		});
	};
	const handleDriveError = (0, import_react.useCallback)((err, fallbackMsg) => {
		if (err instanceof DriveAuthError) {
			if (getKeepLoggedInPreference()) {
				ensureFreshDriveTokenIfKeptLoggedIn().then((refreshed) => {
					if (refreshed) {
						setUser(refreshed.user);
						setDriveAccessToken(refreshed.accessToken);
						showToast("Google Drive session refreshed automatically");
					} else {
						setDriveAccessToken(null);
						showToast(err.message);
					}
				});
				return;
			}
			setDriveAccessToken(null);
			showToast(err.message);
			return;
		}
		console.error(fallbackMsg, err);
		showToast(err instanceof Error ? err.message : fallbackMsg);
	}, [showToast]);
	const refreshLocalLibrary = (0, import_react.useCallback)(async () => {
		const [docs, flds] = await Promise.all([idbGetAllDocuments(), idbGetAllFolders()]);
		setDocuments(docs);
		setFolders(flds);
	}, []);
	const runReadAndBackfillDriveSync = (0, import_react.useCallback)(async (activeUser, token, silent = false) => {
		if (!navigator.onLine) return;
		setSyncing(true);
		try {
			const pulled = await pullDriveWorkspace(activeUser, token);
			setDevices(pulled.devices);
			setDriveFolderId(pulled.driveFolderId);
			setWorkspaceFileId(pulled.workspaceFileId);
			let uploadedNewCount = 0;
			if (pulled.hasUnuploadedLocalPdfs) uploadedNewCount = await backfillLocalPdfsToDrive(token);
			if (!pulled.workspaceFileId) {
				const createdIndex = await /* @__PURE__ */ saveWorkspaceIndexToDrive(activeUser, token, {
					allowOverwriteExisting: false,
					devices: pulled.devices,
					workspaceFileId: null
				});
				if (createdIndex.workspaceFileId) {
					setWorkspaceFileId(createdIndex.workspaceFileId);
					setHasPendingMetadataSync(false);
				}
			}
			await refreshLocalLibrary();
			if (!silent) {
				if (uploadedNewCount > 0) showToast(`Synced Google Drive · Uploaded ${uploadedNewCount} PDF${uploadedNewCount > 1 ? "s" : ""}`);
				else showToast("Google Drive workspace synced");
			}
		} catch (err) {
			handleDriveError(err, "Google Drive sync failed");
		} finally {
			setSyncing(false);
		}
	}, [
		handleDriveError,
		refreshLocalLibrary,
		showToast
	]);
	(0, import_react.useEffect)(() => {
		refreshLocalLibrary();
	}, [refreshLocalLibrary]);
	(0, import_react.useEffect)(() => {
		const onOnline = async () => {
			setIsOnline(true);
			const token = getDriveAccessToken();
			if (user && token) await runReadAndBackfillDriveSync(user, token, true);
		};
		const onOffline = () => setIsOnline(false);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
		};
	}, [user, runReadAndBackfillDriveSync]);
	(0, import_react.useEffect)(() => {
		return initAuth({
			onRestoringDrive: (nextUser) => {
				setUser(nextUser);
				setRestoringDrive(true);
				setAuthReady(true);
			},
			onAuthSuccess: (nextUser, token) => {
				setUser(nextUser);
				setDriveAccessToken(token);
				setRestoringDrive(false);
				setAuthReady(true);
				runReadAndBackfillDriveSync(nextUser, token, true);
			},
			onNeedsDriveAuth: (nextUser) => {
				setUser(nextUser);
				setDriveAccessToken(null);
				setRestoringDrive(false);
				setAuthReady(true);
			},
			onSignedOut: () => {
				setUser(null);
				setDriveAccessToken(null);
				setRestoringDrive(false);
				setDevices([]);
				setDriveFolderId(null);
				setWorkspaceFileId(null);
				setHasPendingMetadataSync(false);
				setAuthReady(true);
			}
		});
	}, [runReadAndBackfillDriveSync]);
	(0, import_react.useEffect)(() => {
		const onKeyDown = (e) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
				if (readerModeRef.current || section === "viewer") return;
				e.preventDefault();
				navigateSection("library");
				setTimeout(() => searchInputRef.current?.focus(), 50);
			} else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
				if (getDocFlowNative()) return;
				e.preventDefault();
				globalOpenInputRef.current?.click();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [navigateSection, section]);
	const handleToggleKeepLoggedIn = (next) => {
		setKeepLoggedIn(next);
	};
	const handleOpenDriveConnect = () => {
		setShowDriveConnectModal(true);
	};
	const executeGoogleDriveSignIn = async (forceAccountChooser = false) => {
		setSigningIn(true);
		try {
			const result = await signInWithGoogleDrive({
				keepLoggedIn,
				forceAccountChooser
			});
			setShowDriveConnectModal(false);
			setUser(result.user);
			setDriveAccessToken(result.accessToken);
			await runReadAndBackfillDriveSync(result.user, result.accessToken, false);
		} catch (err) {
			if (err instanceof UnauthorizedDomainError) {
				setShowDriveConnectModal(false);
				showToast("Google Drive sign-in is not enabled on this domain yet.");
			} else showToast(err instanceof Error ? err.message : "Google Sign-In failed.");
		} finally {
			setSigningIn(false);
		}
	};
	const handleSignOut = async () => {
		await /* @__PURE__ */ signOutGoogle();
		setUser(null);
		setDriveAccessToken(null);
		setDevices([]);
		setDriveFolderId(null);
		setWorkspaceFileId(null);
		setHasPendingMetadataSync(false);
		showToast("Signed out · Local offline cache retained");
	};
	const handleSyncNow = async () => {
		if (!user || !driveAccessToken || !isOnline) {
			if (isOnline && !driveAccessToken) handleOpenDriveConnect();
			return;
		}
		if (hasPendingMetadataSync && workspaceFileId) {
			if (await requestConfirmation({
				title: "Update workspace metadata in Google Drive?",
				description: "This will overwrite docflow-workspace.json in your Google Drive \"DocFlow\" folder with your latest folders, stars, OCR text, summaries, and draft annotations.",
				items: ["My Drive / DocFlow / docflow-workspace.json"],
				confirmLabel: "Update in Google Drive"
			})) {
				setSyncing(true);
				try {
					const saved = await /* @__PURE__ */ saveWorkspaceIndexToDrive(user, driveAccessToken, {
						allowOverwriteExisting: true,
						devices,
						workspaceFileId
					});
					setWorkspaceFileId(saved.workspaceFileId);
					setHasPendingMetadataSync(false);
				} catch (err) {
					handleDriveError(err, "Unable to update workspace metadata in Google Drive");
					setSyncing(false);
					return;
				}
				setSyncing(false);
			}
		}
		await runReadAndBackfillDriveSync(user, driveAccessToken, false);
	};
	const createAndStorePdfDocument = (0, import_react.useCallback)(async (bytes, title, sourceType) => {
		const id = makeSafeId("doc");
		let inspected = {
			pageCount: 1,
			thumbnailDataUrl: "",
			extractedText: ""
		};
		if (sourceType !== "upload" || bytes.byteLength > 2048) try {
			const { inspectPdfQuick } = await __vitePreload(async () => {
				const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
				return { inspectPdfQuick };
			}, __vite__mapDeps([4,1,5,2]), import.meta.url);
			inspected = await Promise.race([inspectPdfQuick(bytes), new Promise((resolve) => setTimeout(() => resolve({
				pageCount: 1,
				thumbnailDataUrl: "",
				extractedText: ""
			}), 3500))]);
		} catch (err) {
			console.warn("[DocFlow] Quick PDF inspection fallback:", err);
		}
		try {
			await idbSavePdfBytes(id, bytes);
		} catch (err) {
			console.warn("[DocFlow] IndexedDB PDF cache warning:", err);
		}
		const token = getDriveAccessToken();
		const canUploadNow = Boolean(user && token && isOnline);
		const now = Date.now();
		const docRecord = {
			id,
			title: title.slice(0, 200),
			folderId: "",
			starred: false,
			pageCount: inspected.pageCount || 1,
			fileSize: bytes.byteLength,
			ocrText: (inspected.extractedText || "").slice(0, 12e4),
			summary: "",
			sourceType,
			lastPlatform: "web",
			thumbnailDataUrl: inspected.thumbnailDataUrl || "",
			hasCloudBlob: false,
			chunkCount: 0,
			cachedOffline: true,
			syncState: canUploadNow ? "syncing" : user ? "pending" : "local-only",
			createdAtMs: now,
			updatedAtMs: now
		};
		try {
			await idbPutDocument(docRecord);
			await refreshLocalLibrary();
		} catch (err) {
			console.warn("[DocFlow] IndexedDB metadata save warning:", err);
		}
		if (canUploadNow && token) {
			if (bytes.byteLength > 0x6400000) showToast("Saved offline · PDF exceeds 100 MB Google Drive upload limit");
			else {
				setSyncing(true);
				uploadNewDocumentToDrive(token, docRecord, bytes).then(async (synced) => {
					setDriveFolderId((prev) => prev || getCachedDocFlowFolderId());
					setActiveDoc((curr) => curr?.id === synced.id ? synced : curr);
					await refreshLocalLibrary();
					showToast(`Saved "${synced.title}.pdf" to Google Drive`);
				}).catch((err) => handleDriveError(err, "Google Drive upload failed")).finally(() => setSyncing(false));
			}
		}
		return docRecord;
	}, [
		user,
		isOnline,
		refreshLocalLibrary,
		showToast,
		handleDriveError
	]);
	const handleUploadFiles = async (fileList, nativePaths, browserHandles) => {
		const files = Array.from(fileList);
		const isPdfFile = (f) => f.type === "application/pdf" || f.type === "application/x-pdf" || f.name.toLowerCase().endsWith(".pdf");
		const isImageFile = (f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(f.name);
		const pdfFiles = files.filter(isPdfFile);
		const imageFiles = files.filter((f) => !isPdfFile(f) && isImageFile(f));
		if (pdfFiles.length === 0 && imageFiles.length === 0 && files.length > 0) {
			showToast("Please select a PDF (.pdf) or image file (.png, .jpg, .webp).");
			return;
		}
		if (pdfFiles.length > 0) {
			let openedCount = 0;
			let largeWarningShown = false;
			for (let i = 0; i < pdfFiles.length; i++) {
				const f = pdfFiles[i];
				try {
					if (f.size === 0) {
						showToast(`"${f.name}" is empty (0 bytes) and cannot be opened.`);
						continue;
					}
					const sizeCheck = validateUploadFileSize(f);
					if (!sizeCheck.ok) {
						showToast(sizeCheck.error || `"${f.name}" exceeds the ${sizeCheck.maxMb} MB browser file size limit.`);
						continue;
					}
					if (sizeCheck.warning && !largeWarningShown) {
						largeWarningShown = true;
						showToast(sizeCheck.warning);
					}
					const buf = await f.arrayBuffer();
					const bytes = new Uint8Array(buf);
					if (!hasValidPdfHeader(bytes)) {
						showToast(`"${f.name}" is not a valid PDF document (missing %PDF header).`);
						continue;
					}
					const created = await createAndStorePdfDocument(bytes, f.name.replace(/\.pdf$/i, ""), "upload");
					const diskPath = nativePaths?.[i];
					if (diskPath) setNativeFilePaths((prev) => ({
						...prev,
						[created.id]: diskPath
					}));
					const fsHandle = browserHandles?.[i];
					if (fsHandle) registerBrowserFileHandle(created.id, fsHandle);
					setActiveDoc(created);
					setActiveBytes(bytes);
					setActiveAnnotations([]);
					openedCount += 1;
				} catch (err) {
					console.error("[123PDFWORLD] Failed to open PDF:", err);
					showToast(err instanceof Error ? `Could not open "${f.name}": ${err.message}` : `Could not open "${f.name}".`);
				}
			}
			if (openedCount > 0) {
				if (!readerModeRef.current) navigateSection("viewer");
				if (!largeWarningShown) showToast(`Opened ${openedCount} PDF${openedCount > 1 ? "s" : ""} in View & Edit mode`);
			}
		}
		if (imageFiles.length > 0 && pdfFiles.length === 0) {
			setPendingScanFiles(imageFiles);
			navigateSection("scanner");
		} else if (imageFiles.length > 0) try {
			const dataUrls = [];
			for (const imgFile of imageFiles) {
				if (imgFile.size === 0) continue;
				const url = await new Promise((resolve, reject) => {
					const r = new FileReader();
					r.onload = () => resolve(String(r.result || ""));
					r.onerror = () => reject(/* @__PURE__ */ new Error(`Could not read image "${imgFile.name}".`));
					r.readAsDataURL(imgFile);
				});
				if (url) dataUrls.push(url);
			}
			if (dataUrls.length === 0) {
				showToast("No readable images were found to convert.");
				return;
			}
			const { createPdfFromScannedCanvases } = await __vitePreload(async () => {
				const { createPdfFromScannedCanvases } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
				return { createPdfFromScannedCanvases };
			}, __vite__mapDeps([4,1,5,2]), import.meta.url);
			const bytes = await createPdfFromScannedCanvases(dataUrls);
			const created = await createAndStorePdfDocument(bytes, imageFiles[0].name.replace(/\.[^.]+$/, ""), "scan");
			setActiveDoc(created);
			setActiveBytes(bytes);
			setActiveAnnotations([]);
			if (!readerModeRef.current) navigateSection("viewer");
			showToast("Converted images to PDF — opened in View & Edit mode");
		} catch (err) {
			console.error("[123PDFWORLD] Failed to convert images to PDF:", err);
			showToast(err instanceof Error ? `Could not convert images to PDF: ${err.message}` : "Could not convert images to PDF.");
		}
	};
	const uploadHandlerRef = (0, import_react.useRef)(handleUploadFiles);
	uploadHandlerRef.current = handleUploadFiles;
	const readerModeRef = (0, import_react.useRef)(readerMode);
	readerModeRef.current = readerMode;
	(0, import_react.useEffect)(() => {
		const win = window;
		if (!win.launchQueue?.setConsumer) return;
		win.launchQueue.setConsumer(async (launchParams) => {
			if (!launchParams?.files?.length) return;
			const loadedFiles = [];
			for (const handle of launchParams.files) try {
				loadedFiles.push(await handle.getFile());
			} catch {}
			if (loadedFiles.length > 0) {
				await uploadHandlerRef.current(loadedFiles);
				if (!readerModeRef.current) navigateSection("viewer");
			}
		});
	}, [navigateSection]);
	(0, import_react.useEffect)(() => {
		const native = getDocFlowNative();
		if (!native) return;
		const toFile = (payload) => {
			const bytes = payload.bytes instanceof Uint8Array ? payload.bytes : new Uint8Array(payload.bytes);
			const copy = new Uint8Array(bytes.byteLength);
			copy.set(bytes);
			return new File([copy.buffer], payload.fileName || "document.pdf", { type: "application/pdf" });
		};
		const openNativePayloads = async (payloads) => {
			if (!payloads?.length) return;
			const files = payloads.map(toFile);
			const paths = payloads.map((p) => p.filePath || "");
			await uploadHandlerRef.current(files, paths);
		};
		native.getPendingPdfs().then(openNativePayloads).catch(() => {});
		const unsubscribe = native.onOpenPdf((payload) => {
			openNativePayloads([payload]);
		});
		return () => {
			unsubscribe();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!pendingDriveFileId || !authReady || driveAccessToken || restoringDrive || signingIn || !isOnline) return;
		setShowDriveConnectModal(true);
		showToast("Connect Google Drive to open your selected Drive PDF in 123PDFWORLD.");
	}, [
		pendingDriveFileId,
		authReady,
		driveAccessToken,
		restoringDrive,
		signingIn,
		isOnline,
		showToast
	]);
	(0, import_react.useEffect)(() => {
		if (!pendingDriveFileId || !driveAccessToken || !isOnline) return;
		let cancelled = false;
		const loadFromDriveHandoff = async () => {
			showToast("Loading PDF from Google Drive into 123PDFWORLD Studio...");
			try {
				const [meta, bytes] = await Promise.all([getDriveFileMeta(driveAccessToken, pendingDriveFileId), downloadPdfFromGoogleDrive(driveAccessToken, pendingDriveFileId)]);
				if (cancelled) return;
				const { inspectPdfQuick } = await __vitePreload(async () => {
					const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
					return { inspectPdfQuick };
				}, __vite__mapDeps([4,1,5,2]), import.meta.url);
				const inspected = await inspectPdfQuick(bytes);
				const docId = meta.appProperties?.docflowId || makeSafeId("doc");
				const cleanTitle = (meta.name || "Drive Document").replace(/\.pdf$/i, "");
				const now = Date.now();
				const docRecord = {
					id: docId,
					title: cleanTitle.slice(0, 200),
					folderId: meta.appProperties?.folderId || "",
					starred: meta.appProperties?.starred === "1",
					pageCount: inspected.pageCount || 1,
					fileSize: bytes.byteLength,
					ocrText: inspected.extractedText.slice(0, 12e4),
					summary: "",
					sourceType: "upload",
					lastPlatform: "web",
					thumbnailDataUrl: inspected.thumbnailDataUrl,
					driveFileId: meta.id,
					driveWebViewLink: meta.webViewLink,
					hasCloudBlob: true,
					chunkCount: 0,
					cachedOffline: true,
					syncState: "synced",
					createdAtMs: now,
					updatedAtMs: now
				};
				await idbSavePdfBytes(docId, bytes);
				await idbPutDocument(docRecord);
				await refreshLocalLibrary();
				if (cancelled) return;
				setActiveDoc(docRecord);
				setActiveBytes(bytes);
				setActiveAnnotations([]);
				setPendingDriveFileId(null);
				setReaderMode(false);
				setSection("viewer");
				window.history.replaceState({}, "", "/viewer");
				showToast(`Opened "${docRecord.title}" from Google Drive in 123PDFWORLD Studio`);
			} catch (err) {
				if (!cancelled) {
					handleDriveError(err, "Unable to open PDF from Google Drive");
					setPendingDriveFileId(null);
				}
			}
		};
		loadFromDriveHandoff();
		return () => {
			cancelled = true;
		};
	}, [
		pendingDriveFileId,
		driveAccessToken,
		isOnline,
		refreshLocalLibrary,
		handleDriveError,
		showToast
	]);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const params = new URLSearchParams(window.location.search);
		const token = (params.get("localHandoff") || "").trim();
		if (!token || !/^[a-f0-9]{48}$/.test(token)) return;
		const rawPort = Number(params.get("handoffPort") || "47219");
		const port = Number.isInteger(rawPort) && rawPort >= 1024 && rawPort <= 65535 ? rawPort : 47219;
		const fallbackName = (params.get("name") || "Document").trim() || "Document";
		window.history.replaceState({}, "", "/viewer");
		setReaderMode(false);
		setSection("viewer");
		let cancelled = false;
		const receiveLocalReaderPdf = async () => {
			showToast(`Loading "${fallbackName}" from Offline Reader...`);
			const candidatePorts = port === 47219 ? [47219] : [port, 47219];
			let resp = null;
			for (const candidatePort of candidatePorts) try {
				const r = await fetch(`http://127.0.0.1:${candidatePort}/handoff/${encodeURIComponent(token)}`, {
					method: "GET",
					mode: "cors",
					cache: "no-store"
				});
				if (r.ok) {
					resp = r;
					break;
				}
			} catch {}
			if (cancelled) return;
			if (!resp) {
				showToast("Could not receive PDF from Offline Reader. Keep 123PDFWORLD Reader open and click \"Open/Edit in 123pdfworld.com\" again.");
				return;
			}
			try {
				const headerTitle = resp.headers.get("X-DocFlow-Title");
				const resolvedTitle = (headerTitle ? decodeURIComponent(headerTitle) : fallbackName).replace(/\.pdf$/i, "");
				const buf = await resp.arrayBuffer();
				const bytes = new Uint8Array(buf);
				if (!bytes.byteLength || cancelled) return;
				const { inspectPdfQuick } = await __vitePreload(async () => {
					const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
					return { inspectPdfQuick };
				}, __vite__mapDeps([4,1,5,2]), import.meta.url);
				const inspected = await inspectPdfQuick(bytes);
				if (cancelled) return;
				const now = Date.now();
				const docId = makeSafeId("doc");
				const docRecord = {
					id: docId,
					title: resolvedTitle.slice(0, 200) || "Document",
					folderId: "",
					starred: false,
					pageCount: inspected.pageCount || 1,
					fileSize: bytes.byteLength,
					ocrText: inspected.extractedText.slice(0, 12e4),
					summary: "",
					sourceType: "upload",
					lastPlatform: "web",
					thumbnailDataUrl: inspected.thumbnailDataUrl,
					hasCloudBlob: false,
					chunkCount: 0,
					cachedOffline: true,
					syncState: "local-only",
					createdAtMs: now,
					updatedAtMs: now
				};
				await idbSavePdfBytes(docId, bytes);
				await idbReplaceAnnotationsForDoc(docId, []);
				await idbPutDocument(docRecord);
				await refreshLocalLibrary();
				if (cancelled) return;
				setActiveDoc(docRecord);
				setActiveBytes(bytes);
				setActiveAnnotations([]);
				setReaderMode(false);
				setSection("viewer");
				showToast(`Opened "${docRecord.title}" in 123pdfworld.com Editor`);
				const existingToken = getDriveAccessToken();
				if (existingToken && navigator.onLine) (async () => {
					try {
						const fId = await ensureDocFlowFolder(existingToken);
						setDriveFolderId(fId);
						const meta = await uploadNewPdfToGoogleDrive(existingToken, fId, docRecord, bytes);
						const syncedDoc = {
							...docRecord,
							driveFileId: meta.id,
							driveWebViewLink: meta.webViewLink,
							hasCloudBlob: true,
							syncState: "synced"
						};
						await idbPutDocument(syncedDoc);
						setActiveDoc((curr) => curr?.id === docId ? syncedDoc : curr);
						await refreshLocalLibrary();
					} catch {}
				})();
			} catch {
				if (!cancelled) showToast("Failed to open handed-off PDF in 123pdfworld.com.");
			}
		};
		receiveLocalReaderPdf();
		return () => {
			cancelled = true;
		};
	}, [refreshLocalLibrary, showToast]);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const rawImportUrl = (new URLSearchParams(window.location.search).get("importUrl") || "").trim();
		if (!rawImportUrl || !/^https?:\/\//i.test(rawImportUrl)) return;
		window.history.replaceState({}, "", "/viewer");
		setReaderMode(false);
		setSection("viewer");
		let cancelled = false;
		const importFromExtensionUrl = async () => {
			showToast("Importing PDF from Chrome link...");
			try {
				let bytes = null;
				try {
					const directResp = await fetch(rawImportUrl, { mode: "cors" });
					if (directResp.ok) {
						const buf = await directResp.arrayBuffer();
						const candidate = new Uint8Array(buf);
						if (new TextDecoder("ascii").decode(candidate.subarray(0, 16)).includes("%PDF-") || (directResp.headers.get("content-type") || "").includes("pdf")) bytes = candidate;
					}
				} catch {}
				if (!bytes) {
					const proxyResp = await fetch("/api/proxy-pdf", {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({ url: rawImportUrl })
					});
					if (proxyResp.ok) {
						const ct = proxyResp.headers.get("content-type") || "";
						if (ct.includes("pdf") || ct.includes("octet-stream")) bytes = new Uint8Array(await proxyResp.arrayBuffer());
					}
				}
				if (cancelled) return;
				if (!bytes || !bytes.byteLength) {
					setSection("library");
					window.history.replaceState({}, "", "/");
					showToast("That site blocks direct cross-site PDF fetching. Download the PDF and drop it into 123PDFWORLD to edit.");
					return;
				}
				const derivedName = decodeURIComponent(rawImportUrl.split("/").pop()?.split("?")[0] || "Imported PDF").replace(/\.pdf$/i, "") || "Imported PDF";
				const { inspectPdfQuick } = await __vitePreload(async () => {
					const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
					return { inspectPdfQuick };
				}, __vite__mapDeps([4,1,5,2]), import.meta.url);
				const inspected = await inspectPdfQuick(bytes);
				if (cancelled) return;
				const now = Date.now();
				const docId = makeSafeId("doc");
				const docRecord = {
					id: docId,
					title: derivedName.slice(0, 200),
					folderId: "",
					starred: false,
					pageCount: inspected.pageCount || 1,
					fileSize: bytes.byteLength,
					ocrText: inspected.extractedText.slice(0, 12e4),
					summary: "",
					sourceType: "url",
					lastPlatform: "web",
					thumbnailDataUrl: inspected.thumbnailDataUrl,
					hasCloudBlob: false,
					chunkCount: 0,
					cachedOffline: true,
					syncState: "local-only",
					createdAtMs: now,
					updatedAtMs: now
				};
				await idbSavePdfBytes(docId, bytes);
				await idbReplaceAnnotationsForDoc(docId, []);
				await idbPutDocument(docRecord);
				await refreshLocalLibrary();
				if (cancelled) return;
				setActiveDoc(docRecord);
				setActiveBytes(bytes);
				setActiveAnnotations([]);
				setReaderMode(false);
				setSection("viewer");
				showToast(`Opened "${docRecord.title}" in 123PDFWORLD Editor`);
			} catch {
				if (!cancelled) {
					setSection("library");
					window.history.replaceState({}, "", "/");
					showToast("Unable to import PDF URL directly. Save the PDF locally and drop it into 123PDFWORLD.");
				}
			}
		};
		importFromExtensionUrl();
		return () => {
			cancelled = true;
		};
	}, [refreshLocalLibrary, showToast]);
	const handleUploadReaderPdfToDrive = async (bytes, title) => {
		const native = getDocFlowNative();
		const cleanTitle = (title || activeDoc?.title || "Document").replace(/\.pdf$/i, "");
		if (native?.handoffPdfToWeb) {
			if (!isOnline) {
				showToast("You are offline. Reconnect to open and edit this PDF in 123pdfworld.com.");
				return;
			}
			setUploadingReaderToDrive(true);
			try {
				const res = await native.handoffPdfToWeb(bytes, cleanTitle);
				if (!res.ok) {
					showToast(res.error || "Could not open PDF in 123pdfworld.com.");
					return;
				}
				showToast(`Opening "${cleanTitle}" in 123pdfworld.com...`);
			} catch (err) {
				showToast(err instanceof Error ? err.message : "Could not open PDF in 123pdfworld.com.");
			} finally {
				setUploadingReaderToDrive(false);
			}
			return;
		}
		if (!native) {
			setUploadingReaderToDrive(true);
			try {
				const { inspectPdfQuick } = await __vitePreload(async () => {
					const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
					return { inspectPdfQuick };
				}, __vite__mapDeps([4,1,5,2]), import.meta.url);
				const inspected = await inspectPdfQuick(bytes);
				const now = Date.now();
				const docId = activeDoc?.id || makeSafeId("doc");
				const updatedDoc = {
					id: docId,
					title: cleanTitle.slice(0, 200),
					folderId: activeDoc?.folderId || "",
					starred: activeDoc?.starred || false,
					pageCount: inspected.pageCount || activeDoc?.pageCount || 1,
					fileSize: bytes.byteLength,
					ocrText: inspected.extractedText || activeDoc?.ocrText || "",
					summary: activeDoc?.summary || "",
					sourceType: activeDoc?.sourceType || "upload",
					lastPlatform: "web",
					thumbnailDataUrl: inspected.thumbnailDataUrl || activeDoc?.thumbnailDataUrl || "",
					driveFileId: activeDoc?.driveFileId,
					driveWebViewLink: activeDoc?.driveWebViewLink,
					hasCloudBlob: activeDoc?.hasCloudBlob || false,
					chunkCount: 0,
					cachedOffline: true,
					syncState: activeDoc?.driveFileId ? "synced" : "local-only",
					createdAtMs: activeDoc?.createdAtMs || now,
					updatedAtMs: now
				};
				await idbSavePdfBytes(docId, bytes);
				await idbReplaceAnnotationsForDoc(docId, []);
				await idbPutDocument(updatedDoc);
				setActiveDoc(updatedDoc);
				setActiveBytes(bytes);
				setActiveAnnotations([]);
				await refreshLocalLibrary();
				setReaderMode(false);
				setSection("viewer");
				if (typeof window !== "undefined") window.history.pushState({}, "", "/viewer");
				showToast(`Opened "${updatedDoc.title}" in 123pdfworld.com Editor`);
				const existingToken = getDriveAccessToken();
				if (existingToken && isOnline && !updatedDoc.driveFileId) (async () => {
					try {
						const folderId = await ensureDocFlowFolder(existingToken);
						setDriveFolderId(folderId);
						const uploadedMeta = await uploadNewPdfToGoogleDrive(existingToken, folderId, updatedDoc, bytes);
						const syncedDoc = {
							...updatedDoc,
							driveFileId: uploadedMeta.id,
							driveWebViewLink: uploadedMeta.webViewLink,
							hasCloudBlob: true,
							syncState: "synced"
						};
						await idbPutDocument(syncedDoc);
						setActiveDoc((curr) => curr?.id === docId ? syncedDoc : curr);
						await refreshLocalLibrary();
					} catch {}
				})();
			} catch (err) {
				showToast(err instanceof Error ? err.message : "Unable to open PDF in 123pdfworld.com.");
			} finally {
				setUploadingReaderToDrive(false);
			}
			return;
		}
		if (!isOnline) {
			showToast("You are offline. Reconnect to upload and open in 123pdfworld.com.");
			return;
		}
		let token = getDriveAccessToken();
		if (!token) {
			setSigningIn(true);
			try {
				const result = await signInWithGoogleDrive();
				setUser(result.user);
				setDriveAccessToken(result.accessToken);
				token = result.accessToken;
			} catch (err) {
				showToast(err instanceof Error ? err.message : "Sign in with Google to upload to 123pdfworld.com.");
				return;
			} finally {
				setSigningIn(false);
			}
		}
		setUploadingReaderToDrive(true);
		try {
			const { inspectPdfQuick } = await __vitePreload(async () => {
				const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
				return { inspectPdfQuick };
			}, __vite__mapDeps([4,1,5,2]), import.meta.url);
			const inspected = await inspectPdfQuick(bytes);
			const now = Date.now();
			const docId = activeDoc?.id || makeSafeId("doc");
			const baseDoc = {
				id: docId,
				title: cleanTitle.slice(0, 200),
				folderId: activeDoc?.folderId || "",
				starred: activeDoc?.starred || false,
				pageCount: inspected.pageCount || activeDoc?.pageCount || 1,
				fileSize: bytes.byteLength,
				ocrText: inspected.extractedText || activeDoc?.ocrText || "",
				summary: activeDoc?.summary || "",
				sourceType: activeDoc?.sourceType || "upload",
				lastPlatform: "web",
				thumbnailDataUrl: inspected.thumbnailDataUrl || activeDoc?.thumbnailDataUrl || "",
				hasCloudBlob: true,
				chunkCount: 0,
				cachedOffline: true,
				syncState: "synced",
				createdAtMs: activeDoc?.createdAtMs || now,
				updatedAtMs: now
			};
			const folderId = await ensureDocFlowFolder(token);
			setDriveFolderId(folderId);
			const uploadedMeta = await uploadNewPdfToGoogleDrive(token, folderId, baseDoc, bytes);
			const syncedDoc = {
				...baseDoc,
				driveFileId: uploadedMeta.id,
				driveWebViewLink: uploadedMeta.webViewLink
			};
			await idbSavePdfBytes(docId, bytes);
			await idbReplaceAnnotationsForDoc(docId, []);
			await idbPutDocument(syncedDoc);
			setActiveDoc(syncedDoc);
			setActiveBytes(bytes);
			setActiveAnnotations([]);
			await refreshLocalLibrary();
			const targetUrl = `https://123pdfworld.com/?driveFileId=${encodeURIComponent(uploadedMeta.id)}`;
			await native.openExternal(targetUrl);
			showToast(`Uploaded "${syncedDoc.title}.pdf" · Opening in 123pdfworld.com`);
		} catch (err) {
			handleDriveError(err, "Failed to upload PDF to 123pdfworld.com");
		} finally {
			setUploadingReaderToDrive(false);
		}
	};
	const handleImportUrl = async (url, customTitle) => {
		const resp = await fetch("/api/proxy-pdf", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ url })
		});
		if (!resp.ok) {
			const errJson = await resp.json().catch(() => ({ error: "Failed to fetch URL" }));
			throw new Error(errJson.error || "Failed to import PDF from URL.");
		}
		const buf = await resp.arrayBuffer();
		const bytes = new Uint8Array(buf);
		const derivedName = customTitle || decodeURIComponent(url.split("/").pop()?.split("?")[0] || "Imported PDF").replace(/\.pdf$/i, "") || "Imported PDF";
		const created = await createAndStorePdfDocument(bytes, derivedName, "url");
		setActiveDoc(created);
		setActiveBytes(bytes);
		setActiveAnnotations([]);
		if (!readerModeRef.current) navigateSection("viewer");
		showToast(`Imported "${created.title}" — opened in View & Edit mode`);
	};
	const handleCreateBlankPdf = async () => {
		try {
			const [{ PDFDocument }, { saveAsPdf20 }] = await Promise.all([__vitePreload(() => import("./es-aCXhuy4m.js").then((n) => n.t), __vite__mapDeps([5,1]), import.meta.url), __vitePreload(() => import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g), __vite__mapDeps([4,1,5,2]), import.meta.url)]);
			const title = `Untitled Document ${documents.length + 1}`;
			const pdf = await PDFDocument.create();
			pdf.addPage([595.28, 841.89]);
			let bytes;
			try {
				bytes = await saveAsPdf20(pdf, { title });
			} catch {
				bytes = await pdf.save();
			}
			const created = await createAndStorePdfDocument(bytes, title, "upload");
			setActiveDoc(created);
			setActiveBytes(bytes);
			setActiveAnnotations([]);
			navigateSection("viewer");
			showToast(`Created "${title}" — ready to edit`);
		} catch (err) {
			console.error("[DocFlow] Failed to create blank PDF:", err);
			showToast(err instanceof Error ? `Could not create blank PDF: ${err.message}` : "Could not create blank PDF. Please try again.");
		}
	};
	const handleTrySamplePdf = async (mode) => {
		try {
			const [{ PDFDocument, StandardFonts, rgb }, { saveAsPdf20 }] = await Promise.all([__vitePreload(() => import("./es-aCXhuy4m.js").then((n) => n.t), __vite__mapDeps([5,1]), import.meta.url), __vitePreload(() => import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g), __vite__mapDeps([4,1,5,2]), import.meta.url)]);
			const pdf = await PDFDocument.create();
			const page = pdf.addPage([595.28, 841.89]);
			const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
			const regular = await pdf.embedFont(StandardFonts.Helvetica);
			page.drawRectangle({
				x: 40,
				y: 745,
				width: 515,
				height: 60,
				color: rgb(.145, .388, .922)
			});
			page.drawText("123PDFWORLD — Interactive Sample Document", {
				x: 56,
				y: 780,
				size: 17,
				font: bold,
				color: rgb(1, 1, 1)
			});
			page.drawText("100% Private Browser Processing  |  Read Aloud  |  Edit & Sign  |  Convert to Word & Excel", {
				x: 56,
				y: 759,
				size: 9.5,
				font: regular,
				color: rgb(.86, .92, 1)
			});
			page.drawText("1. Try Read Aloud, Audiobook & Sing Aloud", {
				x: 44,
				y: 715,
				size: 13,
				font: bold,
				color: rgb(.09, .14, .25)
			});
			[
				"Welcome to 123PDFWORLD! Click the Read Aloud speaker icon in the toolbar to hear this",
				"page read naturally with live word highlighting. You can switch languages, adjust speed,",
				"turn study notes into an Audiobook, or even try Sing Aloud melody mode — all free.",
				"Double-click any text or choose Edit & Sign to modify words, highlight key points, or add",
				"your handwritten signature without uploading a single byte to any third-party server."
			].forEach((line, idx) => {
				page.drawText(line, {
					x: 44,
					y: 693 - idx * 16,
					size: 10.5,
					font: regular,
					color: rgb(.2, .25, .33)
				});
			});
			page.drawText("2. Quarterly Budget Summary (Ready for Word / Excel Export)", {
				x: 44,
				y: 590,
				size: 13,
				font: bold,
				color: rgb(.09, .14, .25)
			});
			const tableX = 44;
			const colWidths = [
				165,
				110,
				110,
				122
			];
			const rows = [
				[
					"Department / Category",
					"Planned (USD)",
					"Actual (USD)",
					"Status"
				],
				[
					"Cloud & Hosting",
					"1,200.00",
					"980.00",
					"Under Budget"
				],
				[
					"Design & 3D Assets",
					"2,500.00",
					"2,450.00",
					"On Track"
				],
				[
					"OCR & Voice Testing",
					"1,800.00",
					"1,620.00",
					"Under Budget"
				],
				[
					"Community Support",
					"900.00",
					"890.00",
					"Completed"
				],
				[
					"Total Quarterly Spend",
					"6,400.00",
					"5,940.00",
					"Saved 460.00"
				]
			];
			rows.forEach((row, rIdx) => {
				const y = 556 - rIdx * 28;
				const isHeader = rIdx === 0;
				const isTotal = rIdx === rows.length - 1;
				page.drawRectangle({
					x: tableX,
					y,
					width: colWidths.reduce((a, b) => a + b, 0),
					height: 28,
					color: isHeader ? rgb(.118, .251, .686) : isTotal ? rgb(.93, .96, 1) : rIdx % 2 === 0 ? rgb(.97, .98, .99) : rgb(1, 1, 1),
					borderColor: rgb(.78, .83, .9),
					borderWidth: .75
				});
				let cx = tableX;
				row.forEach((cell, cIdx) => {
					page.drawText(cell, {
						x: cx + 8,
						y: y + 9,
						size: isHeader || isTotal ? 10 : 9.5,
						font: isHeader || isTotal ? bold : regular,
						color: isHeader ? rgb(1, 1, 1) : rgb(.1, .15, .25)
					});
					cx += colWidths[cIdx];
					if (cIdx < row.length - 1) page.drawLine({
						start: {
							x: cx,
							y
						},
						end: {
							x: cx,
							y: y + 28
						},
						thickness: .6,
						color: rgb(.78, .83, .9)
					});
				});
			});
			page.drawText("3. Approval & E-Signature Practice Box", {
				x: 44,
				y: 374,
				size: 13,
				font: bold,
				color: rgb(.09, .14, .25)
			});
			page.drawRectangle({
				x: 44,
				y: 268,
				width: 507,
				height: 92,
				color: rgb(.98, .99, 1),
				borderColor: rgb(.58, .72, .95),
				borderWidth: 1
			});
			page.drawText("Approved By: ________________________     Date: _______________", {
				x: 62,
				y: 325,
				size: 10.5,
				font: regular,
				color: rgb(.22, .28, .38)
			});
			page.drawText("Tip: Use the Sign tool to draw, type, or upload your signature directly inside this box.", {
				x: 62,
				y: 290,
				size: 9.5,
				font: regular,
				color: rgb(.35, .42, .52)
			});
			const title = mode === "convert" ? "123PDFWORLD Sample Budget Table" : mode === "read-aloud" ? "123PDFWORLD Read Aloud Sample" : "123PDFWORLD Interactive Sample";
			let bytes;
			try {
				bytes = await saveAsPdf20(pdf, { title });
			} catch {
				bytes = await pdf.save();
			}
			const created = await createAndStorePdfDocument(bytes, title, "upload");
			setActiveDoc(created);
			setActiveBytes(bytes);
			setActiveAnnotations([]);
			if (mode === "convert") {
				setAiStudioMode("ocr-office");
				navigateSection("ai-studio");
				showToast("Sample table PDF loaded — click Word (.docx), Excel (.xlsx), or PPTX to convert instantly!");
			} else if (mode === "read-aloud") {
				navigateSection("viewer");
				showToast("Sample PDF ready — click the Read Aloud speaker button in the toolbar to listen or sing!");
			} else {
				navigateSection("viewer");
				showToast("Sample PDF loaded — click Edit, Highlight, or Sign in the toolbar to try it live!");
			}
		} catch (err) {
			console.error("[DocFlow] Failed to create sample PDF:", err);
			showToast("Could not open sample PDF. Please try again.");
		}
	};
	const loadDocumentAndOpen = async (docItem, targetSection = "viewer") => {
		let bytes = await idbGetPdfBytes(docItem.id);
		let resolvedDoc = docItem;
		const token = getDriveAccessToken();
		if (!bytes && token && isOnline) {
			showToast("Downloading PDF from Google Drive...");
			try {
				const downloaded = await downloadDocumentBlobFromDrive(token, docItem);
				if (downloaded) {
					bytes = downloaded.bytes;
					const { inspectPdfQuick } = await __vitePreload(async () => {
						const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
						return { inspectPdfQuick };
					}, __vite__mapDeps([4,1,5,2]), import.meta.url);
					const inspected = await inspectPdfQuick(bytes);
					resolvedDoc = {
						...docItem,
						driveFileId: downloaded.driveFileId,
						driveWebViewLink: downloaded.driveWebViewLink || docItem.driveWebViewLink,
						pageCount: inspected.pageCount || docItem.pageCount,
						fileSize: bytes.byteLength,
						thumbnailDataUrl: inspected.thumbnailDataUrl || docItem.thumbnailDataUrl,
						cachedOffline: true,
						hasCloudBlob: true,
						syncState: "synced"
					};
					await idbPutDocument(resolvedDoc);
					await refreshLocalLibrary();
				}
			} catch (err) {
				handleDriveError(err, "Failed to download PDF from Google Drive");
				return;
			}
		}
		if (!bytes) {
			if (!isOnline) showToast("You are offline and this PDF is not cached on this device yet.");
			else if (!token) showToast("Sign in with Google to download this PDF from your Google Drive.");
			else showToast("This PDF could not be found in your Google Drive \"DocFlow\" folder.");
			return;
		}
		const anns = await idbGetAnnotationsForDoc(docItem.id);
		setActiveDoc(resolvedDoc);
		setActiveBytes(bytes);
		setActiveAnnotations(anns);
		navigateSection(targetSection);
	};
	const handleToggleStar = async (docItem) => {
		await idbPutDocument({
			...docItem,
			starred: !docItem.starred,
			updatedAtMs: Date.now()
		});
		if (driveConnected) setHasPendingMetadataSync(true);
		await refreshLocalLibrary();
	};
	const handleMoveToFolder = async (docItem, folderId) => {
		await idbPutDocument({
			...docItem,
			folderId,
			updatedAtMs: Date.now()
		});
		if (driveConnected) setHasPendingMetadataSync(true);
		await refreshLocalLibrary();
		const targetName = folderId ? folders.find((f) => f.id === folderId)?.name || "folder" : "MyPDFs";
		showToast(`Moved "${docItem.title}" to ${targetName}`);
	};
	const handleShareDoc = async (docItem) => {
		const native = getDocFlowNative();
		const fileName = docItem.title.toLowerCase().endsWith(".pdf") ? docItem.title : `${docItem.title}.pdf`;
		const loadDocBytes = async () => {
			let bytes = await idbGetPdfBytes(docItem.id);
			const token = getDriveAccessToken();
			if (!bytes && token && isOnline && docItem.driveFileId) {
				const downloaded = await downloadDocumentBlobFromDrive(token, docItem);
				if (downloaded) bytes = downloaded.bytes;
			}
			return bytes;
		};
		if (native?.sharePdf) try {
			const bytes = await loadDocBytes();
			if (bytes && bytes.length > 0) {
				if ((await native.sharePdf(fileName, bytes))?.shared) {
					showToast(`Opened share options for "${docItem.title}"`);
					return "shared";
				}
			}
		} catch {}
		const nav = typeof navigator !== "undefined" ? navigator : null;
		if (nav && typeof nav.share === "function") try {
			const bytes = await loadDocBytes();
			if (bytes) {
				const pdfBlob = new Blob([bytes.slice()], { type: "application/pdf" });
				const pdfFile = new File([pdfBlob], fileName, { type: "application/pdf" });
				if (typeof nav.canShare === "function" && nav.canShare({ files: [pdfFile] })) {
					await nav.share({
						title: docItem.title,
						text: `Shared from 123PDFWORLD: ${fileName}`,
						files: [pdfFile]
					});
					showToast(`Shared "${docItem.title}"`);
					return "shared";
				}
			}
			if (docItem.driveWebViewLink) {
				await nav.share({
					title: docItem.title,
					text: `View "${docItem.title}"`,
					url: docItem.driveWebViewLink
				});
				showToast(`Shared link for "${docItem.title}"`);
				return "shared";
			}
		} catch (err) {
			if (err instanceof DOMException && err.name === "AbortError") return "shared";
		}
		return "modal";
	};
	const handleDeleteDoc = async (docItem) => {
		const token = getDriveAccessToken();
		const willDeleteInDrive = Boolean(token && isOnline && docItem.driveFileId);
		if (!await requestConfirmation({
			title: willDeleteInDrive ? "Delete PDF from Google Drive?" : "Delete PDF from this device?",
			description: willDeleteInDrive ? `Are you sure you want to permanently delete "${docItem.title}.pdf" from your Google Drive "DocFlow" folder and this device? This action cannot be undone.` : `Are you sure you want to remove "${docItem.title}" from this device's offline library?`,
			items: [willDeleteInDrive ? `My Drive / DocFlow / ${docItem.title}.pdf` : docItem.title],
			confirmLabel: willDeleteInDrive ? "Delete from Google Drive" : "Delete",
			destructive: true
		})) return;
		try {
			if (willDeleteInDrive && token) {
				setSyncing(true);
				await /* @__PURE__ */ deleteDocumentFromDrive(token, docItem);
				if (user) {
					const saved = await /* @__PURE__ */ saveWorkspaceIndexToDrive(user, token, {
						allowOverwriteExisting: true,
						devices,
						workspaceFileId
					});
					setWorkspaceFileId(saved.workspaceFileId);
					setHasPendingMetadataSync(false);
				}
			} else await idbDeleteDocument(docItem.id);
			if (activeDoc?.id === docItem.id) {
				setActiveDoc(null);
				setActiveBytes(null);
				setActiveAnnotations([]);
			}
			await refreshLocalLibrary();
			showToast(willDeleteInDrive ? `Deleted "${docItem.title}" from Google Drive` : `Deleted "${docItem.title}"`);
		} catch (err) {
			handleDriveError(err, "Failed to delete PDF from Google Drive");
		} finally {
			setSyncing(false);
		}
	};
	const handleDownloadDoc = async (docItem) => {
		let bytes = await idbGetPdfBytes(docItem.id);
		const token = getDriveAccessToken();
		if (!bytes && token && isOnline) {
			showToast("Downloading PDF from Google Drive...");
			try {
				const downloaded = await downloadDocumentBlobFromDrive(token, docItem);
				if (downloaded) {
					bytes = downloaded.bytes;
					await idbPutDocument({
						...docItem,
						driveFileId: downloaded.driveFileId,
						driveWebViewLink: downloaded.driveWebViewLink || docItem.driveWebViewLink,
						cachedOffline: true,
						hasCloudBlob: true,
						syncState: "synced"
					});
					await refreshLocalLibrary();
				}
			} catch (err) {
				handleDriveError(err, "Failed to download PDF from Google Drive");
				return;
			}
		}
		if (!bytes) {
			showToast(!token ? "Sign in with Google to download this PDF from your Google Drive." : "PDF file is not available offline yet.");
			return;
		}
		const name = docItem.title.toLowerCase().endsWith(".pdf") ? docItem.title : `${docItem.title}.pdf`;
		const { triggerDownload } = await __vitePreload(async () => {
			const { triggerDownload } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
			return { triggerDownload };
		}, __vite__mapDeps([4,1,5,2]), import.meta.url);
		triggerDownload(bytes, name);
	};
	const handleCreateFolder = async (name, color) => {
		const now = Date.now();
		await idbPutFolder({
			id: makeSafeId("fld"),
			name: name.slice(0, 80),
			color,
			createdAtMs: now,
			updatedAtMs: now
		});
		if (driveConnected) setHasPendingMetadataSync(true);
		await refreshLocalLibrary();
	};
	const handleDeleteFolder = async (folder) => {
		const token = getDriveAccessToken();
		const willUpdateDrive = Boolean(user && token && isOnline);
		if (!await requestConfirmation({
			title: willUpdateDrive ? "Delete folder from Google Drive workspace?" : "Delete folder?",
			description: willUpdateDrive ? `Delete the "${folder.name}" folder and update docflow-workspace.json in your Google Drive? Documents inside will remain in your library.` : `Delete the "${folder.name}" folder? Documents inside will remain in your library.`,
			items: [folder.name],
			confirmLabel: "Delete Folder",
			destructive: true
		})) return;
		await idbDeleteFolder(folder.id);
		for (const d of documents.filter((doc) => doc.folderId === folder.id)) await idbPutDocument({
			...d,
			folderId: "",
			updatedAtMs: Date.now()
		});
		await refreshLocalLibrary();
		if (willUpdateDrive && user && token) {
			setSyncing(true);
			try {
				const saved = await /* @__PURE__ */ saveWorkspaceIndexToDrive(user, token, {
					allowOverwriteExisting: true,
					devices,
					workspaceFileId
				});
				setWorkspaceFileId(saved.workspaceFileId);
				setHasPendingMetadataSync(false);
				showToast(`Deleted folder "${folder.name}"`);
			} catch (err) {
				handleDriveError(err, "Failed to update folders in Google Drive");
			} finally {
				setSyncing(false);
			}
		}
	};
	const handleSaveDraftAnnotations = async (docId, annotations) => {
		setActiveAnnotations(annotations);
		await idbReplaceAnnotationsForDoc(docId, annotations);
		if (driveConnected) setHasPendingMetadataSync(true);
	};
	const handleUpdateExistingPdfBytes = async (docId, newBytes) => {
		const target = documents.find((d) => d.id === docId) || activeDoc;
		if (!target) return;
		let inspected = {
			pageCount: target.pageCount || 1,
			thumbnailDataUrl: target.thumbnailDataUrl || "",
			extractedText: target.ocrText || ""
		};
		try {
			const { inspectPdfQuick } = await __vitePreload(async () => {
				const { inspectPdfQuick } = await import("./pdfEngine-Bx7t_u3s.js").then((n) => n.g);
				return { inspectPdfQuick };
			}, __vite__mapDeps([4,1,5,2]), import.meta.url);
			inspected = await inspectPdfQuick(newBytes);
		} catch {}
		await idbSavePdfBytes(docId, newBytes);
		await idbReplaceAnnotationsForDoc(docId, []);
		setActiveBytes(newBytes);
		setActiveAnnotations([]);
		const updated = {
			...target,
			pageCount: inspected.isPasswordProtected ? target.pageCount : inspected.pageCount,
			fileSize: newBytes.byteLength,
			thumbnailDataUrl: inspected.thumbnailDataUrl || target.thumbnailDataUrl,
			ocrText: inspected.extractedText || target.ocrText,
			lastPlatform: "web",
			syncState: driveConnected ? "pending" : "local-only",
			updatedAtMs: Date.now()
		};
		setActiveDoc(updated);
		await idbPutDocument(updated);
		await refreshLocalLibrary();
		const token = getDriveAccessToken();
		if (!token || !isOnline) {
			showToast(`Saved "${updated.title}" locally`);
			`${updated.title}`;
			return;
		}
		if (target.driveFileId) {
			if (!await requestConfirmation({
				title: "Update PDF in Google Drive?",
				description: `Overwrite "${target.title}.pdf" in your Google Drive "DocFlow" folder with these saved changes? Click Cancel to keep the changes locally on this device only.`,
				items: [`My Drive / DocFlow / ${target.title}.pdf`],
				confirmLabel: "Update in Google Drive"
			})) {
				showToast("Saved locally on this device (Google Drive file unchanged)");
				`${updated.title}`;
				return;
			}
			setSyncing(true);
			try {
				const synced = await overwriteDocumentInDrive(token, updated, newBytes);
				setActiveDoc(synced);
				if (user) {
					const saved = await /* @__PURE__ */ saveWorkspaceIndexToDrive(user, token, {
						allowOverwriteExisting: true,
						devices,
						workspaceFileId
					});
					setWorkspaceFileId(saved.workspaceFileId);
					setHasPendingMetadataSync(false);
				}
				await refreshLocalLibrary();
				showToast(`Updated "${synced.title}.pdf" in Google Drive`);
				`${synced.title}`;
			} catch (err) {
				handleDriveError(err, "Failed to update PDF in Google Drive");
			} finally {
				setSyncing(false);
			}
		} else {
			setSyncing(true);
			try {
				const synced = await uploadNewDocumentToDrive(token, updated, newBytes);
				setActiveDoc(synced);
				await refreshLocalLibrary();
				showToast(`Saved "${synced.title}.pdf" to Google Drive`);
				`${synced.title}`;
			} catch (err) {
				handleDriveError(err, "Failed to upload PDF to Google Drive");
			} finally {
				setSyncing(false);
			}
		}
	};
	const handleUpdateOcrAndSummary = async (docId, ocrText, summary) => {
		const target = documents.find((d) => d.id === docId) || activeDoc;
		if (!target) return;
		const updated = {
			...target,
			ocrText: ocrText.slice(0, 12e4),
			summary: summary.slice(0, 12e3),
			updatedAtMs: Date.now()
		};
		if (activeDoc?.id === docId) setActiveDoc(updated);
		await idbPutDocument(updated);
		if (driveConnected) setHasPendingMetadataSync(true);
		await refreshLocalLibrary();
	};
	const handleRemoveDevice = async (deviceId) => {
		const target = devices.find((d) => d.id === deviceId);
		const token = getDriveAccessToken();
		if (!await requestConfirmation({
			title: "Disconnect device from Google Drive sync?",
			description: `Remove "${target?.deviceName || deviceId}" from your synced devices list in Google Drive?`,
			items: [target?.deviceName || deviceId],
			confirmLabel: "Remove Device",
			destructive: true
		})) return;
		const nextDevices = devices.filter((d) => d.id !== deviceId);
		setDevices(nextDevices);
		if (user && token && isOnline) {
			setSyncing(true);
			try {
				const saved = await /* @__PURE__ */ saveWorkspaceIndexToDrive(user, token, {
					allowOverwriteExisting: true,
					devices: nextDevices,
					workspaceFileId
				});
				setWorkspaceFileId(saved.workspaceFileId);
				showToast("Device removed from Google Drive sync");
			} catch (err) {
				handleDriveError(err, "Failed to update devices in Google Drive");
			} finally {
				setSyncing(false);
			}
		}
	};
	const navItems = [
		{
			id: "library",
			label: t("nav.library"),
			icon: FolderOpen,
			cartoonIcon: "library",
			iconBg: "bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
			iconColor: "text-blue-600 dark:text-[#60a5fa]",
			activeClass: "bg-white text-slate-900 border-blue-200 shadow-xs dark:bg-[#182849] dark:text-white dark:border-blue-400/35 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
		},
		{
			id: "viewer",
			label: t("nav.viewer"),
			icon: BookOpen,
			cartoonIcon: "viewer",
			iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400",
			iconColor: "text-indigo-600 dark:text-[#818cf8]",
			activeClass: "bg-white text-slate-900 border-emerald-200 shadow-xs dark:bg-[#182849] dark:text-white dark:border-emerald-400/35 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
		},
		{
			id: "scanner",
			label: t("nav.scanner"),
			icon: Camera,
			cartoonIcon: "scanner",
			iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
			iconColor: "text-emerald-600 dark:text-[#34d399]",
			activeClass: "bg-white text-slate-900 border-cyan-200 shadow-xs dark:bg-[#182849] dark:text-white dark:border-cyan-400/35 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
		},
		{
			id: "organizer",
			label: t("nav.organizer"),
			icon: Layers,
			cartoonIcon: "organizer",
			iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400",
			iconColor: "text-rose-600 dark:text-[#fb7185]",
			activeClass: "bg-white text-slate-900 border-purple-200 shadow-xs dark:bg-[#182849] dark:text-white dark:border-purple-400/35 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
		},
		{
			id: "tools",
			label: t("nav.tools"),
			icon: Wrench,
			cartoonIcon: "tools",
			iconBg: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300",
			iconColor: "text-cyan-700 dark:text-[#22d3ee]",
			activeClass: "bg-white text-slate-900 border-rose-200 shadow-xs dark:bg-[#182849] dark:text-white dark:border-rose-400/35 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
		},
		{
			id: "ai-studio",
			label: t("nav.ocrConvert"),
			icon: Sparkles,
			cartoonIcon: "ocr",
			iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
			iconColor: "text-amber-600 dark:text-[#fbbf24]",
			activeClass: "bg-white text-slate-900 border-amber-200 shadow-xs dark:bg-[#182849] dark:text-white dark:border-amber-400/35 dark:shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
		}
	];
	if (legalPage) return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
		fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
			fileName: _jsxFileName$1,
			lineNumber: 2386,
			columnNumber: 27
		}, this),
		children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LegalPage, {
			page: legalPage,
			onNavigate: navigateLegal
		}, void 0, false, {
			fileName: _jsxFileName$1,
			lineNumber: 2387,
			columnNumber: 9
		}, this)
	}, void 0, false, {
		fileName: _jsxFileName$1,
		lineNumber: 2386,
		columnNumber: 7
	}, this);
	if (readerMode) {
		const openOnlineUrl = driveHandoffInfo ? `https://123pdfworld.com/?driveFileId=${encodeURIComponent(driveHandoffInfo.driveFileId)}` : "https://123pdfworld.com/";
		return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
			className: "h-dvh w-full max-w-full overflow-hidden flex flex-col bg-slate-100 text-slate-900",
			children: [
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
					ref: globalOpenInputRef,
					type: "file",
					multiple: true,
					accept: "application/pdf",
					"aria-label": "Open local PDF files",
					onChange: (e) => {
						if (e.target.files?.length) {
							handleUploadFiles(e.target.files);
							e.target.value = "";
						}
					},
					className: "hidden"
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2400,
					columnNumber: 9
				}, this),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("header", {
					className: `${isReadingAloudActive ? "hidden" : activeDoc && activeBytes ? getDocFlowNative()?.platform === "android" ? "hidden" : "hidden md:flex" : "flex"} h-[68px] w-full max-w-full min-w-0 overflow-x-auto docflow-header-scroll bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-5 items-center justify-between gap-2 sm:gap-3 shrink-0 z-30`,
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center gap-2.5 min-w-0 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
							type: "button",
							onClick: () => {
								setActiveDoc(null);
								setActiveBytes(null);
							},
							className: "flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 shrink-0",
							title: "123PDFWORLD Offline PDF Reader Home",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DocFlowLogo, {
								size: "sm",
								tone: "dark"
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2437,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2428,
							columnNumber: 13
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-blue-500/20 border border-blue-400/30 text-blue-200 text-[11px] font-semibold whitespace-nowrap",
							children: "Offline Reader"
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2439,
							columnNumber: 13
						}, this)]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 2427,
						columnNumber: 11
					}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => {
									const native = getDocFlowNative();
									if (native) {
										native.pickPdfFiles().then((payloads) => {
											if (!payloads?.length) return;
											const files = payloads.map((p) => {
												const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
												const copy = new Uint8Array(b.byteLength);
												copy.set(b);
												return new File([copy.buffer], p.fileName || "document.pdf", { type: "application/pdf" });
											});
											handleUploadFiles(files, payloads.map((p) => p.filePath || ""));
										});
										return;
									}
									globalOpenInputRef.current?.click();
								},
								className: "inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FolderOpen, { className: "w-3.5 h-3.5 text-blue-400" }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2471,
									columnNumber: 15
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "hidden sm:inline",
									children: "Open PDF"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2472,
									columnNumber: 15
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2445,
								columnNumber: 13
							}, this),
							!isAirGapDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => {
									if (activeDoc && activeBytes) {
										if (readerWebHandoffTriggerRef.current) readerWebHandoffTriggerRef.current();
										else handleUploadReaderPdfToDrive(activeBytes, activeDoc.title);
										return;
									}
									exitReaderModeToStudio();
								},
								disabled: Boolean(activeDoc && activeBytes && uploadingReaderToDrive),
								title: activeDoc && activeBytes ? "Directly upload and open this PDF in 123pdfworld.com for full Editing, OCR, Organizing & Conversion" : "Switch to full 123pdfworld.com Studio (OCR, In-Place Edit, Scanner, Merge/Split, Office Convert)",
								className: "inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap disabled:opacity-60",
								children: activeDoc && activeBytes ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2499,
									columnNumber: 21
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: uploadingReaderToDrive ? "Opening in 123pdfworld.com..." : "Open/Edit in 123pdfworld.com" }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2500,
									columnNumber: 21
								}, this)] }, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2498,
									columnNumber: 19
								}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LayoutGrid, { className: "w-3.5 h-3.5" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2508,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "hidden md:inline",
										children: "123pdfworld.com Studio"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2509,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "md:hidden",
										children: "Full Studio"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2510,
										columnNumber: 21
									}, this)
								] }, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2507,
									columnNumber: 19
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2476,
								columnNumber: 15
							}, this),
							!getDocFlowNative()?.isNativeDesktop && (driveConnected && user ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: handleSignOut,
								title: `Signed in as ${user.email || user.displayName} (Click to sign out)`,
								className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LogOut, { className: "w-3.5 h-3.5 text-slate-400" }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2524,
									columnNumber: 19
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "hidden lg:inline max-w-[110px] truncate",
									children: user.displayName || user.email
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2525,
									columnNumber: 19
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2518,
								columnNumber: 17
							}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: handleOpenDriveConnect,
								disabled: signingIn || restoringDrive || !isOnline,
								className: "hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(GoogleDriveLogo, { className: "w-3.5 h-3.5" }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2536,
									columnNumber: 19
								}, this), signingIn ? "Connecting..." : restoringDrive ? "Restoring Drive..." : user ? "Reconnect Drive" : "Connect Drive"]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2530,
								columnNumber: 17
							}, this)),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LanguageSelector, { compact: true }, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2547,
								columnNumber: 13
							}, this),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(MobileReaderAppMenu, {
								activeDocTitle: activeDoc?.title,
								activePdfBytes: activeBytes,
								onOpenLocalFile: () => {
									const native = getDocFlowNative();
									if (native) {
										native.pickPdfFiles().then((payloads) => {
											if (!payloads?.length) return;
											const files = payloads.map((p) => {
												const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
												const copy = new Uint8Array(b.byteLength);
												copy.set(b);
												return new File([copy.buffer], p.fileName || "document.pdf", { type: "application/pdf" });
											});
											handleUploadFiles(files, payloads.map((p) => p.filePath || ""));
										});
										return;
									}
									globalOpenInputRef.current?.click();
								},
								onShowToast: showToast,
								variant: "dark"
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2549,
								columnNumber: 13
							}, this)
						]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 2444,
						columnNumber: 11
					}, this)]
				}, void 0, true, {
					fileName: _jsxFileName$1,
					lineNumber: 2416,
					columnNumber: 9
				}, this),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("main", {
					className: "flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden",
					children: activeDoc && activeBytes ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
						fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2583,
							columnNumber: 33
						}, this),
						children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PdfViewerEditor, {
							mode: "reader",
							docItem: activeDoc,
							pdfBytes: activeBytes,
							initialAnnotations: activeAnnotations,
							onSaveDraftAnnotations: handleSaveDraftAnnotations,
							onSaveFlattenedPdf: handleUpdateExistingPdfBytes,
							onReadingAloudChange: setIsReadingAloudActive,
							onBackToLibrary: () => {
								setActiveDoc(null);
								setActiveBytes(null);
							},
							onOpenLocalFile: () => {
								const native = getDocFlowNative();
								if (native) {
									native.pickPdfFiles().then((payloads) => {
										if (!payloads?.length) return;
										const files = payloads.map((p) => {
											const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
											const copy = new Uint8Array(b.byteLength);
											copy.set(b);
											return new File([copy.buffer], p.fileName || "document.pdf", { type: "application/pdf" });
										});
										handleUploadFiles(files, payloads.map((p) => p.filePath || ""));
									});
									return;
								}
								globalOpenInputRef.current?.click();
							},
							onUploadToDriveAndOpenOnline: isAirGapDesktop ? void 0 : handleUploadReaderPdfToDrive,
							onRegisterWebHandoffTrigger: (fn) => {
								readerWebHandoffTriggerRef.current = fn;
							},
							uploadingToDrive: uploadingReaderToDrive,
							userEmail: user?.email || null,
							userDisplayName: user?.displayName || null,
							googleConnected: driveConnected,
							isOnline,
							onConnectGoogle: handleOpenDriveConnect,
							nativeFilePath: activeDoc ? nativeFilePaths[activeDoc.id] || null : null,
							onUpdateNativeFilePath: (docId, fp) => setNativeFilePaths((prev) => ({
								...prev,
								[docId]: fp
							}))
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2584,
							columnNumber: 15
						}, this)
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2583,
						columnNumber: 13
					}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(StandaloneReaderHome, {
						documents,
						isOnline,
						onOpenLocalFiles: (files) => void handleUploadFiles(files),
						onTriggerOpenPicker: () => {
							const native = getDocFlowNative();
							if (native) {
								native.pickPdfFiles().then((payloads) => {
									if (!payloads?.length) return;
									const files = payloads.map((p) => {
										const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
										const copy = new Uint8Array(b.byteLength);
										copy.set(b);
										return new File([copy.buffer], p.fileName || "document.pdf", { type: "application/pdf" });
									});
									handleUploadFiles(files, payloads.map((p) => p.filePath || ""));
								});
								return;
							}
							globalOpenInputRef.current?.click();
						},
						onOpenRecentDoc: (doc) => {
							(async () => {
								const bytes = await idbGetPdfBytes(doc.id);
								if (!bytes) {
									showToast("This PDF is not cached locally yet.");
									return;
								}
								const anns = await idbGetAnnotationsForDoc(doc.id);
								setActiveDoc(doc);
								setActiveBytes(bytes);
								setActiveAnnotations(anns);
							})();
						},
						onSwitchToFullStudio: () => exitReaderModeToStudio()
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2637,
						columnNumber: 13
					}, this)
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2581,
					columnNumber: 9
				}, this),
				driveHandoffInfo && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4",
					children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-emerald-50/70",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-2.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(FileCheck2, { className: "w-5 h-5" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2688,
										columnNumber: 21
									}, this)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2687,
									columnNumber: 19
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("h3", {
										className: "text-sm font-semibold text-slate-900 truncate",
										children: "Uploaded to Google Drive"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2691,
										columnNumber: 21
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
										className: "text-xs text-slate-600 truncate",
										children: [
											"My Drive / DocFlow / ",
											driveHandoffInfo.title,
											".pdf"
										]
									}, void 0, true, {
										fileName: _jsxFileName$1,
										lineNumber: 2694,
										columnNumber: 21
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2690,
									columnNumber: 19
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2686,
								columnNumber: 17
							}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setDriveHandoffInfo(null),
								className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70",
								"aria-label": "Close Drive handoff dialog",
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(X, { className: "w-4 h-4" }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2705,
									columnNumber: 19
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2699,
								columnNumber: 17
							}, this)]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 2685,
							columnNumber: 15
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "p-5 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
									className: "text-xs text-slate-600 leading-relaxed",
									children: [
										"Your PDF (with all highlights, signatures, or lock applied) is safely uploaded to your Google Drive. Open it in ",
										/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("strong", { children: "123pdfworld.com" }, void 0, false, {
											fileName: _jsxFileName$1,
											lineNumber: 2711,
											columnNumber: 131
										}, this),
										" for full in-place text editing, multi-language OCR, page organizer, compression, and Office conversion."
									]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2710,
									columnNumber: 17
								}, this),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => {
										setDriveHandoffInfo(null);
										exitReaderModeToStudio("viewer");
									},
									className: "w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LayoutGrid, { className: "w-4 h-4" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2722,
										columnNumber: 19
									}, this), "Continue in 123PDFWORLD Full Studio Now"]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2714,
									columnNumber: 17
								}, this),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: openOnlineUrl,
									target: "_blank",
									rel: "noopener noreferrer",
									onClick: () => setDriveHandoffInfo(null),
									className: "w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ExternalLink, { className: "w-4 h-4" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2733,
										columnNumber: 19
									}, this), "Open with 123pdfworld.com in Browser"]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2726,
									columnNumber: 17
								}, this),
								driveHandoffInfo.webViewLink && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
									href: driveHandoffInfo.webViewLink,
									target: "_blank",
									rel: "noopener noreferrer",
									className: "w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(CloudUpload, { className: "w-3.5 h-3.5" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2744,
										columnNumber: 21
									}, this), "View File in Google Drive"]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2738,
									columnNumber: 19
								}, this)
							]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 2709,
							columnNumber: 15
						}, this)]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 2684,
						columnNumber: 13
					}, this)
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2683,
					columnNumber: 11
				}, this),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(OfflineIndicator, {}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2753,
					columnNumber: 9
				}, this),
				toast && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg border border-slate-700",
					children: toast
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2756,
					columnNumber: 11
				}, this),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ConfirmActionModal, {
					request: pendingConfirm?.request || null,
					busy: syncing,
					onConfirm: () => resolveConfirmation(true),
					onCancel: () => resolveConfirmation(false)
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2761,
					columnNumber: 9
				}, this),
				/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DriveConnectModal, {
					open: showDriveConnectModal,
					isReconnect: Boolean(user),
					accountEmail: user?.email || null,
					keepLoggedIn,
					busy: signingIn,
					onToggleKeepLoggedIn: handleToggleKeepLoggedIn,
					onContinue: (forceChooser) => void executeGoogleDriveSignIn(Boolean(forceChooser)),
					onClose: () => setShowDriveConnectModal(false)
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2768,
					columnNumber: 9
				}, this),
				showDonateModal && !isAirGapDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
					fallback: null,
					children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(SupportDonateModal, {
						open: showDonateModal,
						onClose: () => setShowDonateModal(false),
						defaultEmail: user?.email || null,
						defaultName: user?.displayName || null,
						promptReason: donatePromptReason,
						taskLabel: donateTaskLabel
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2781,
						columnNumber: 13
					}, this)
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 2780,
					columnNumber: 11
				}, this)
			]
		}, void 0, true, {
			fileName: _jsxFileName$1,
			lineNumber: 2399,
			columnNumber: 7
		}, this);
	}
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
		className: "h-dvh w-full max-w-full overflow-hidden flex flex-col bg-[#f8fafc] text-slate-900 dark:bg-[#0b1120] dark:text-[#f8fafc] relative",
		onDragEnter: (e) => {
			if (section === "library") return;
			if (e.dataTransfer?.types?.includes("Files")) {
				globalDragDepthRef.current += 1;
				setGlobalDragActive(true);
			}
		},
		onDragOver: (e) => {
			if (section === "library") return;
			if (e.dataTransfer?.types?.includes("Files")) e.preventDefault();
		},
		onDragLeave: (e) => {
			if (section === "library") return;
			if (e.dataTransfer?.types?.includes("Files")) {
				globalDragDepthRef.current = Math.max(0, globalDragDepthRef.current - 1);
				if (globalDragDepthRef.current === 0) setGlobalDragActive(false);
			}
		},
		onDrop: (e) => {
			if (section === "library") return;
			globalDragDepthRef.current = 0;
			setGlobalDragActive(false);
			if (e.dataTransfer?.files?.length) {
				e.preventDefault();
				handleUploadFiles(e.dataTransfer.files);
			}
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("input", {
				ref: globalOpenInputRef,
				type: "file",
				multiple: true,
				"aria-label": "Open PDF or image files",
				onChange: (e) => {
					if (e.target.files?.length) {
						handleUploadFiles(e.target.files);
						e.target.value = "";
					}
				},
				className: "hidden"
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 2829,
				columnNumber: 7
			}, this),
			globalDragActive && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed inset-0 z-50 bg-blue-600/15 dark:bg-blue-950/60 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none",
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "rounded-3xl bg-white dark:bg-[#111c34] border-2 border-dashed border-blue-500 px-10 py-8 text-center shadow-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
						className: "font-display text-lg font-extrabold text-slate-900 dark:text-white",
						children: "Drop PDF or Image anywhere to open"
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2846,
						columnNumber: 13
					}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("p", {
						className: "text-xs text-slate-500 dark:text-slate-400 mt-1",
						children: "Processed privately in your browser — zero server uploads"
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2849,
						columnNumber: 13
					}, this)]
				}, void 0, true, {
					fileName: _jsxFileName$1,
					lineNumber: 2845,
					columnNumber: 11
				}, this)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 2844,
				columnNumber: 9
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("header", {
				className: `${section === "viewer" && isReadingAloudActive || section === "tools" && formsFocusMode ? "hidden" : "flex"} h-[58px] sm:h-[64px] w-full max-w-full min-w-0 bg-white/92 dark:bg-[#0b1120]/88 backdrop-blur-xl border-b border-slate-200/90 dark:border-white/[0.08] px-2.5 sm:px-4 lg:px-5 items-center justify-between gap-2 sm:gap-3 shrink-0 z-30`,
				children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: toggleSidebarCollapsed,
						title: sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar",
						"aria-label": sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar",
						className: "hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 hover:border-blue-300 dark:bg-white/[0.04] dark:hover:bg-white/[0.09] dark:border-white/[0.08] transition-colors shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
							name: sidebarCollapsed ? "panel-open" : "panel-close",
							size: "sm",
							animate: false
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2872,
							columnNumber: 13
						}, this)
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2865,
						columnNumber: 11
					}, this), section !== "library" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						onClick: () => navigateSection("library"),
						title: "Back to 123PDFWORLD Home",
						"aria-label": "Back to 123PDFWORLD Home",
						className: "inline-flex lg:hidden items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 dark:bg-white/[0.04] dark:border-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-100 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
							name: "library",
							size: "xs",
							animate: false
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2886,
							columnNumber: 15
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Home" }, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 2887,
							columnNumber: 15
						}, this)]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 2879,
						columnNumber: 13
					}, this)]
				}, void 0, true, {
					fileName: _jsxFileName$1,
					lineNumber: 2864,
					columnNumber: 9
				}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
					className: "flex-1 min-w-0 overflow-x-auto docflow-header-scroll flex items-center justify-end gap-1.5 sm:gap-2 py-1",
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("nav", {
						"aria-label": "Primary PDF Tools",
						className: "hidden md:flex lg:hidden 2xl:flex items-center gap-1 bg-slate-100/90 dark:bg-white/[0.04] p-1 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shrink-0 mr-auto",
						children: navItems.map((item) => {
							const active = section === item.id;
							return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => navigateSection(item.id),
								className: `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 border ${active ? item.activeClass : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/[0.06]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: item.cartoonIcon,
									size: "sm",
									animate: active
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2912,
									columnNumber: 19
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: item.label }, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2913,
									columnNumber: 19
								}, this)]
							}, item.id, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2902,
								columnNumber: 17
							}, this);
						})
					}, void 0, false, {
						fileName: _jsxFileName$1,
						lineNumber: 2895,
						columnNumber: 11
					}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: "flex items-center gap-1.5 shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(BackgroundTaskHeaderButton, {
								onNavigateSection: navigateSection,
								onShowToast: showToast
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2920,
								columnNumber: 13
							}, this),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LanguageSelector, {}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2924,
								columnNumber: 13
							}, this),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ThemeSelector, {}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2925,
								columnNumber: 13
							}, this),
							!isAirGapDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setShowDemoModal(true),
								title: "Watch complete end-to-end HD Demo Video (Read Aloud, Audiobook, Sing Aloud & Offline Readers)",
								className: "hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200 hover:border-indigo-300 dark:text-indigo-200 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 dark:border-indigo-500/30 rounded-xl transition-colors whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: "demo",
									size: "sm",
									animate: false
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2933,
									columnNumber: 17
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "hidden lg:inline",
									children: "Demo"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2934,
									columnNumber: 17
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2927,
								columnNumber: 15
							}, this),
							!isAirGapDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: openManualDonateModal,
								title: "Support 123PDFWORLD — Help keep every PDF tool free forever",
								className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50/90 hover:bg-rose-100 border border-rose-200 hover:border-rose-300 dark:text-rose-200 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:border-rose-500/30 rounded-xl transition-colors whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: "donate",
									size: "sm",
									animate: false
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2944,
									columnNumber: 17
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "hidden sm:inline",
									children: "Donate"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2945,
									columnNumber: 17
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2938,
								columnNumber: 15
							}, this),
							/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: enterReaderMode,
								title: "Switch to Standalone Offline PDF Reader mode (View, Highlight, Lock, eSign & Certificate Sign)",
								className: "hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 dark:text-slate-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.09] dark:border-white/[0.08] rounded-xl transition-colors whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: "reader",
									size: "sm",
									animate: false
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2954,
									columnNumber: 15
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "hidden xl:inline",
									children: "Reader"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2955,
									columnNumber: 15
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2948,
								columnNumber: 13
							}, this),
							isOwner && !readerMode && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => setShowTrafficModal(true),
								title: "Private Visitor Traffic (Admin Only)",
								className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 dark:text-slate-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.09] dark:border-white/[0.08] rounded-xl transition-colors whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: "traffic",
									size: "sm",
									animate: false
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2964,
									columnNumber: 17
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "hidden xl:inline",
									children: "Traffic"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 2965,
									columnNumber: 17
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2958,
								columnNumber: 15
							}, this),
							!authReady ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "text-xs font-medium text-slate-500 dark:text-slate-400 px-1",
								children: "Loading..."
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 2969,
								columnNumber: 15
							}, this) : user && driveConnected ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-1.5 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => setShowSyncModal(true),
									title: "Google Drive & Android Sync",
									className: "inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-slate-50 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-white/[0.08] transition-colors shrink-0",
									children: [user.photoURL ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("img", {
										src: user.photoURL,
										alt: user.displayName || "User",
										width: 24,
										height: 24,
										referrerPolicy: "no-referrer",
										className: "w-6 h-6 rounded-full border border-slate-200 dark:border-white/15 object-cover"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2979,
										columnNumber: 21
									}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(GoogleDriveLogo, { className: "w-4 h-4" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2988,
										columnNumber: 21
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										"data-no-translate": "true",
										className: "hidden 2xl:inline text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[110px] truncate",
										children: user.displayName || user.email
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 2990,
										columnNumber: 19
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2972,
									columnNumber: 17
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: handleSignOut,
									className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-white/20 dark:hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "signout",
										size: "sm",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3002,
										columnNumber: 19
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "hidden xl:inline",
										children: "Sign out"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3003,
										columnNumber: 19
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 2997,
									columnNumber: 17
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 2971,
								columnNumber: 15
							}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-1.5 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(GoogleSignInButton, {
									onClick: handleOpenDriveConnect,
									disabled: signingIn || restoringDrive,
									compact: true,
									tone: "auto",
									icon: "drive",
									label: signingIn ? "Connecting..." : restoringDrive ? "Restoring..." : user ? "Reconnect" : "Drive Sync"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3008,
									columnNumber: 17
								}, this), user && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: handleSignOut,
									title: "Sign out",
									className: "p-1.5 rounded-xl text-slate-500 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-white dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:bg-white/[0.09] transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "signout",
										size: "sm",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3031,
										columnNumber: 21
									}, this)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3025,
									columnNumber: 19
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 3007,
								columnNumber: 15
							}, this)
						]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 2919,
						columnNumber: 11
					}, this)]
				}, void 0, true, {
					fileName: _jsxFileName$1,
					lineNumber: 2893,
					columnNumber: 9
				}, this)]
			}, void 0, true, {
				fileName: _jsxFileName$1,
				lineNumber: 2857,
				columnNumber: 7
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "flex-1 flex min-h-0 overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("aside", {
					className: `${section === "tools" && formsFocusMode ? "hidden" : "hidden lg:flex"} bg-white/92 dark:bg-[#0b1120]/78 border-r border-slate-200/90 dark:border-white/[0.08] flex-col justify-between shrink-0 overflow-y-auto overflow-x-visible transition-[width,padding] duration-200 ${sidebarCollapsed ? "w-[84px] py-4 px-3 items-center" : "w-[258px] xl:w-[270px] p-4"}`,
					children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: `flex flex-col ${sidebarCollapsed ? "items-center gap-3 w-full" : "gap-1.5 w-full"}`,
						children: [!sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex items-center justify-between px-2 mb-1",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500",
								children: "PDF Workspace"
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3052,
								columnNumber: 17
							}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: toggleSidebarCollapsed,
								title: "Collapse side toolbar",
								"aria-label": "Collapse side toolbar",
								className: "p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.06] transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: "panel-close",
									size: "xs",
									animate: false
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3062,
									columnNumber: 19
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3055,
								columnNumber: 17
							}, this)]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3051,
							columnNumber: 15
						}, this), navItems.map((item) => {
							const active = section === item.id;
							return sidebarCollapsed ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => navigateSection(item.id),
								title: item.label,
								"aria-label": item.label,
								className: `w-13 h-13 rounded-2xl border flex items-center justify-center transition-all ${active ? "bg-blue-600/10 border-blue-500 ring-2 ring-blue-500/25 shadow-[0_6px_16px_rgba(37,99,235,0.22)] dark:bg-blue-500/20 dark:border-blue-400" : "bg-slate-50 border-slate-200 hover:bg-white hover:border-blue-300 dark:bg-white/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.08] dark:hover:border-white/20"}`,
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: item.cartoonIcon,
									size: "md",
									animate: active
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3081,
									columnNumber: 19
								}, this)
							}, item.id, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3069,
								columnNumber: 17
							}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
								type: "button",
								onClick: () => navigateSection(item.id),
								title: item.label,
								className: `w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-[13px] font-semibold transition-all whitespace-nowrap border ${active ? item.activeClass : "bg-transparent text-slate-700 border-transparent hover:bg-slate-100/90 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-white/[0.05] dark:hover:text-white"}`,
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
									name: item.cartoonIcon,
									size: "md",
									animate: active
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3095,
									columnNumber: 19
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
									className: "truncate",
									children: item.label
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3096,
									columnNumber: 19
								}, this)]
							}, item.id, true, {
								fileName: _jsxFileName$1,
								lineNumber: 3084,
								columnNumber: 17
							}, this);
						})]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 3049,
						columnNumber: 11
					}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
						className: `${sidebarCollapsed ? "flex flex-col items-center gap-2.5 w-full pt-4 border-t border-slate-200 dark:border-white/[0.08]" : "pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-4 w-full"}`,
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: sidebarCollapsed ? "flex flex-col items-center gap-2.5 w-full" : "space-y-2",
							children: [
								sidebarCollapsed ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => navigateSection("downloads"),
									title: "Downloads",
									"aria-label": "Downloads",
									className: `w-12 h-12 rounded-2xl border flex items-center justify-center transition-all ${section === "downloads" ? "bg-blue-600/15 border-blue-500 ring-2 ring-blue-500/25" : "bg-slate-50 border-slate-200 hover:bg-white hover:border-blue-300 dark:bg-white/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.08]"}`,
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "apps",
										size: "md",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3122,
										columnNumber: 19
									}, this)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3111,
									columnNumber: 17
								}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => navigateSection("downloads"),
									title: "Downloads — Offline PDF Readers & Asta Chamma on Google Play",
									className: `w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${section === "downloads" ? "bg-blue-600 text-white border-blue-500 shadow-sm" : "bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-white dark:bg-white/[0.04] dark:text-slate-200 dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-white/[0.08]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "apps",
										size: "sm",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3135,
										columnNumber: 19
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Downloads" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3136,
										columnNumber: 19
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3125,
									columnNumber: 17
								}, this),
								!isAirGapDesktop && (sidebarCollapsed ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => setShowDemoModal(true),
									title: "Watch Full HD Demo Video",
									"aria-label": "Watch Full HD Demo Video",
									className: "w-12 h-12 rounded-2xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 hover:border-indigo-300 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 flex items-center justify-center transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "demo",
										size: "md",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3148,
										columnNumber: 21
									}, this)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3141,
									columnNumber: 19
								}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => setShowDemoModal(true),
									title: "Watch or Download Complete HD Demo Video",
									className: "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200 dark:hover:bg-indigo-500/20 transition-all whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "demo",
										size: "sm",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3157,
										columnNumber: 21
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Watch Demo Video" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3158,
										columnNumber: 21
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3151,
									columnNumber: 19
								}, this)),
								!isAirGapDesktop && (sidebarCollapsed ? /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: openManualDonateModal,
									title: "Support / Donate to keep 123PDFWORLD free",
									"aria-label": "Support / Donate",
									className: "w-12 h-12 rounded-2xl border border-rose-200 bg-rose-50/70 hover:bg-rose-50 hover:border-rose-300 dark:border-rose-500/30 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 flex items-center justify-center transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "donate",
										size: "md",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3171,
										columnNumber: 21
									}, this)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3164,
									columnNumber: 19
								}, this) : /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: openManualDonateModal,
									title: "Voluntary support to keep 123PDFWORLD free forever",
									className: "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold border border-rose-200 bg-rose-50/70 text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20 transition-all whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "donate",
										size: "sm",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3180,
										columnNumber: 21
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Support / Donate" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3181,
										columnNumber: 21
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3174,
									columnNumber: 19
								}, this)),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => setShowSyncModal(true),
									title: "Drive & Android Sync",
									"aria-label": "Drive & Android Sync",
									className: sidebarCollapsed ? "w-12 h-12 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors" : "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "inline-flex items-center gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
											name: "sync",
											size: sidebarCollapsed ? "md" : "sm",
											animate: false
										}, void 0, false, {
											fileName: _jsxFileName$1,
											lineNumber: 3197,
											columnNumber: 19
										}, this), !sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Drive & Android" }, void 0, false, {
											fileName: _jsxFileName$1,
											lineNumber: 3198,
											columnNumber: 41
										}, this)]
									}, void 0, true, {
										fileName: _jsxFileName$1,
										lineNumber: 3196,
										columnNumber: 17
									}, this), !sidebarCollapsed && driveConnected && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										className: "font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-500/20 px-1.5 py-0.5 rounded-md tabular-nums",
										children: devices.length
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3201,
										columnNumber: 19
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3185,
									columnNumber: 15
								}, this),
								sidebarCollapsed && user && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: handleSignOut,
									title: "Sign Out",
									"aria-label": "Sign Out",
									className: "w-12 h-12 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors",
									children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
										name: "signout",
										size: "md",
										animate: false
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3214,
										columnNumber: 19
									}, this)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3207,
									columnNumber: 17
								}, this)
							]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3109,
							columnNumber: 13
						}, this), !sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_jsx_dev_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", { children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 mb-2 block",
							children: "Shortcuts"
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3222,
							columnNumber: 19
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "space-y-1.5 text-xs text-slate-600 dark:text-slate-400",
							children: [
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Search Library" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3227,
										columnNumber: 23
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("kbd", {
										className: "font-mono text-[11px] bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/[0.05] dark:text-slate-300 dark:border-white/10 px-1.5 py-0.5 rounded",
										children: "Ctrl+F"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3228,
										columnNumber: 23
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3226,
									columnNumber: 21
								}, this),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Open File" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3233,
										columnNumber: 23
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("kbd", {
										className: "font-mono text-[11px] bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/[0.05] dark:text-slate-300 dark:border-white/10 px-1.5 py-0.5 rounded",
										children: "Ctrl+O"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3234,
										columnNumber: 23
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3232,
									columnNumber: 21
								}, this),
								/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", { children: "Undo / Redo" }, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3239,
										columnNumber: 23
									}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("kbd", {
										className: "font-mono text-[11px] bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/[0.05] dark:text-slate-300 dark:border-white/10 px-1.5 py-0.5 rounded",
										children: "Ctrl+Z / Y"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3240,
										columnNumber: 23
									}, this)]
								}, void 0, true, {
									fileName: _jsxFileName$1,
									lineNumber: 3238,
									columnNumber: 21
								}, this)
							]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3225,
							columnNumber: 19
						}, this)] }, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3221,
							columnNumber: 17
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "pt-3 border-t border-slate-200 dark:border-white/[0.08]",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 mb-1.5 block",
								children: "Info & Legal"
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3248,
								columnNumber: 19
							}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400",
								children: [
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "/support",
										onClick: (e) => {
											e.preventDefault();
											navigateLegal("support");
										},
										className: "hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-2",
										children: "Support"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3252,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										"aria-hidden": "true",
										className: "text-slate-400 dark:text-slate-600",
										children: "·"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3262,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "/about",
										onClick: (e) => {
											e.preventDefault();
											navigateLegal("about");
										},
										className: "hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-2",
										children: "About"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3263,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										"aria-hidden": "true",
										className: "text-slate-400 dark:text-slate-600",
										children: "·"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3273,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "/privacy",
										onClick: (e) => {
											e.preventDefault();
											navigateLegal("privacy-policy");
										},
										className: "hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-2",
										children: "Privacy"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3274,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
										"aria-hidden": "true",
										className: "text-slate-400 dark:text-slate-600",
										children: "·"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3284,
										columnNumber: 21
									}, this),
									/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("a", {
										href: "/terms",
										onClick: (e) => {
											e.preventDefault();
											navigateLegal("terms-and-conditions");
										},
										className: "hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-2",
										children: "Terms"
									}, void 0, false, {
										fileName: _jsxFileName$1,
										lineNumber: 3285,
										columnNumber: 21
									}, this)
								]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 3251,
								columnNumber: 19
							}, this)]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3247,
							columnNumber: 17
						}, this)] }, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3220,
							columnNumber: 15
						}, this)]
					}, void 0, true, {
						fileName: _jsxFileName$1,
						lineNumber: 3102,
						columnNumber: 11
					}, this)]
				}, void 0, true, {
					fileName: _jsxFileName$1,
					lineNumber: 3042,
					columnNumber: 9
				}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("main", {
					className: `flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden ${section === "library" || section === "downloads" ? "docflow-blueprint-bg text-slate-900 dark:text-[#f8fafc]" : "bg-slate-50 text-slate-900"}`,
					children: [
						pendingDriveFileId && !driveAccessToken && authReady && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "bg-blue-50 dark:bg-[#182849] border-b border-blue-200 dark:border-blue-500/30 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-900 dark:text-blue-100 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
								className: "font-medium",
								children: "A PDF from Google Drive is ready to open in 123PDFWORLD Studio. Sign in with Google to load it."
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3311,
								columnNumber: 15
							}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: handleOpenDriveConnect,
									disabled: signingIn || restoringDrive,
									className: "px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold",
									children: signingIn ? "Connecting..." : restoringDrive ? "Restoring..." : "Sign in with Google"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3315,
									columnNumber: 17
								}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
									type: "button",
									onClick: () => {
										setPendingDriveFileId(null);
										window.history.replaceState({}, "", "/");
									},
									className: "px-2 py-1.5 rounded-lg text-blue-700 hover:bg-blue-100 dark:text-blue-200 dark:hover:bg-white/10 font-medium",
									children: "Dismiss"
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3323,
									columnNumber: 17
								}, this)]
							}, void 0, true, {
								fileName: _jsxFileName$1,
								lineNumber: 3314,
								columnNumber: 15
							}, this)]
						}, void 0, true, {
							fileName: _jsxFileName$1,
							lineNumber: 3310,
							columnNumber: 13
						}, this),
						/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: section === "library" ? "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full" : "hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(LibraryWorkspace, {
								documents,
								folders,
								searchQuery,
								onSearchChange: setSearchQuery,
								searchInputRef,
								isOnline,
								isSignedIn: Boolean(user),
								isOwner,
								driveConnected,
								driveFolderUrl,
								hasPendingMetadataSync,
								syncing,
								onConnectDrive: handleOpenDriveConnect,
								onSyncNow: handleSyncNow,
								onUploadFiles: handleUploadFiles,
								onImportUrl: handleImportUrl,
								onCreateBlankPdf: handleCreateBlankPdf,
								onNavigateFeature: navigateFeature,
								onOpenDocument: (docItem) => loadDocumentAndOpen(docItem, "viewer"),
								onOpenInTool: (docItem, target) => loadDocumentAndOpen(docItem, target),
								onToggleStar: handleToggleStar,
								onMoveToFolder: handleMoveToFolder,
								onShareDocument: handleShareDoc,
								onDeleteDocument: handleDeleteDoc,
								onDownloadDocument: handleDownloadDoc,
								onCreateFolder: handleCreateFolder,
								onDeleteFolder: handleDeleteFolder,
								onOpenScanner: () => navigateSection("scanner"),
								onOpenPdfToImage: () => {
									setAiStudioMode("pdf-to-image");
									navigateSection("ai-studio");
								},
								onNavigateSection: (next) => {
									if (next === "ai-studio") setAiStudioMode("ocr-office");
									navigateSection(next);
								},
								onNavigateLegal: navigateLegal,
								onOpenDonate: !isAirGapDesktop ? openManualDonateModal : void 0,
								onTrySamplePdf: handleTrySamplePdf,
								onOpenDemo: !isAirGapDesktop ? () => setShowDemoModal(true) : void 0,
								userDisplayName: user?.displayName || null
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3339,
								columnNumber: 13
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3338,
							columnNumber: 11
						}, this),
						visitedSections.viewer && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: section === "viewer" ? "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full" : "hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
								fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3386,
									columnNumber: 35
								}, this),
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PdfViewerEditor, {
									docItem: activeDoc,
									pdfBytes: activeBytes,
									initialAnnotations: activeAnnotations,
									onSaveDraftAnnotations: handleSaveDraftAnnotations,
									onSaveFlattenedPdf: handleUpdateExistingPdfBytes,
									onBackToLibrary: () => navigateSection("library"),
									userEmail: user?.email || null,
									userDisplayName: user?.displayName || null,
									googleConnected: driveConnected,
									isOnline,
									onConnectGoogle: handleOpenDriveConnect,
									onReadingAloudChange: setIsReadingAloudActive
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3387,
									columnNumber: 17
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3386,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3385,
							columnNumber: 13
						}, this),
						visitedSections.scanner && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: section === "scanner" ? "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full" : "hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
								fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3407,
									columnNumber: 35
								}, this),
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PhotoScanner, {
									initialFiles: pendingScanFiles,
									onSaveScannedPdf: async (bytes, title) => {
										const created = await createAndStorePdfDocument(bytes, title, "scan");
										setPendingScanFiles(void 0);
										setActiveDoc(created);
										setActiveBytes(bytes);
										setActiveAnnotations([]);
										navigateSection("viewer");
										`${created.title}`;
									},
									userEmail: user?.email || null,
									googleConnected: driveConnected,
									isOnline,
									onConnectGoogle: handleOpenDriveConnect
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3408,
									columnNumber: 17
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3407,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3406,
							columnNumber: 13
						}, this),
						visitedSections.organizer && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: section === "organizer" ? "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full" : "hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
								fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3430,
									columnNumber: 35
								}, this),
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PdfOrganizer, {
									documents,
									activeDoc,
									activeBytes,
									onSelectDoc: (docItem) => loadDocumentAndOpen(docItem, "organizer"),
									onSaveNewPdf: async (bytes, title, sourceType) => {
										const created = await createAndStorePdfDocument(bytes, title, sourceType);
										setActiveDoc(created);
										setActiveBytes(bytes);
										setActiveAnnotations([]);
										`${created.title}`;
									},
									onUpdateExistingPdf: handleUpdateExistingPdfBytes
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3431,
									columnNumber: 17
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3430,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3429,
							columnNumber: 13
						}, this),
						visitedSections.tools && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: section === "tools" ? "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full" : "hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
								fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3451,
									columnNumber: 35
								}, this),
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(PdfToolsSuite, {
									documents,
									activeDoc,
									activeBytes,
									initialToolId: activeToolId,
									onSelectedToolChange: handleSelectedToolChange,
									onSelectDoc: (docItem) => loadDocumentAndOpen(docItem, "tools"),
									onFormsFocusModeChange: setFormsFocusMode,
									onSaveNewPdf: async (bytes, title, sourceType) => {
										const created = await createAndStorePdfDocument(bytes, title, sourceType);
										setActiveDoc(created);
										setActiveBytes(bytes);
										setActiveAnnotations([]);
										`${created.title}`;
									}
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3452,
									columnNumber: 17
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3451,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3450,
							columnNumber: 13
						}, this),
						visitedSections["ai-studio"] && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: section === "ai-studio" ? "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full" : "hidden",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
								fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3474,
									columnNumber: 35
								}, this),
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(AiStudio, {
									documents,
									activeDoc,
									activeBytes,
									initialMode: aiStudioMode,
									onSelectDoc: (docItem) => loadDocumentAndOpen(docItem, "ai-studio"),
									onUploadFiles: handleUploadFiles,
									onUpdateOcrAndSummary: handleUpdateOcrAndSummary,
									userEmail: user?.email || null,
									googleConnected: driveConnected,
									isOnline,
									onConnectGoogle: handleOpenDriveConnect
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3475,
									columnNumber: 17
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3474,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3473,
							columnNumber: 13
						}, this),
						section === "downloads" && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
							className: "flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full",
							children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
								fallback: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ToolFallback, {}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3494,
									columnNumber: 35
								}, this),
								children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DownloadsPage, {
									isOwner,
									userEmail: user?.email || null,
									onBackToLibrary: () => navigateSection("library"),
									onOpenReaderMode: enterReaderMode,
									onConnectDrive: handleOpenDriveConnect,
									onNavigateLegal: navigateLegal,
									onOpenDemo: () => setShowDemoModal(true)
								}, void 0, false, {
									fileName: _jsxFileName$1,
									lineNumber: 3495,
									columnNumber: 17
								}, this)
							}, void 0, false, {
								fileName: _jsxFileName$1,
								lineNumber: 3494,
								columnNumber: 15
							}, this)
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3493,
							columnNumber: 13
						}, this),
						(section === "organizer" || section === "tools" && !formsFocusMode || section === "ai-studio") && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(GoogleAdSlot, {
							placement: "tool",
							isOnline,
							isOwner,
							className: "shrink-0 rounded-none border-x-0 border-b-0 border-t border-slate-200 px-4 sm:px-6"
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3509,
							columnNumber: 13
						}, this)
					]
				}, void 0, true, {
					fileName: _jsxFileName$1,
					lineNumber: 3302,
					columnNumber: 9
				}, this)]
			}, void 0, true, {
				fileName: _jsxFileName$1,
				lineNumber: 3041,
				columnNumber: 7
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("nav", {
				"aria-label": "Mobile Navigation",
				className: `${section === "tools" && formsFocusMode ? "hidden" : "lg:hidden grid"} h-16 bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-lg border-t border-slate-200 dark:border-white/[0.08] grid-cols-6 shrink-0`,
				children: navItems.map((item) => {
					const active = section === item.id;
					return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("button", {
						type: "button",
						"data-no-3d": true,
						onClick: () => navigateSection(item.id),
						className: `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${active ? "text-blue-600 bg-blue-50/70 dark:text-[#60a5fa] dark:bg-blue-500/10" : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"}`,
						children: [/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(Cartoon3DIcon, {
							name: item.cartoonIcon,
							size: "sm",
							animate: active
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3540,
							columnNumber: 15
						}, this), /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("span", {
							className: "truncate max-w-full px-1",
							children: item.label.split(" ")[0]
						}, void 0, false, {
							fileName: _jsxFileName$1,
							lineNumber: 3541,
							columnNumber: 15
						}, this)]
					}, item.id, true, {
						fileName: _jsxFileName$1,
						lineNumber: 3529,
						columnNumber: 13
					}, this);
				})
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3520,
				columnNumber: 7
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(BackgroundTaskFloatingDock, {
				activeSection: section,
				onNavigateSection: navigateSection
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3547,
				columnNumber: 7
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(OfflineIndicator, {}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3552,
				columnNumber: 7
			}, this),
			toast && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)("div", {
				className: "fixed bottom-16 lg:bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#111c34] text-white text-xs font-medium shadow-2xl border border-slate-700 dark:border-blue-500/35",
				children: toast
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3555,
				columnNumber: 9
			}, this),
			showSyncModal && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
				fallback: null,
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DeviceSyncModal, {
					open: showSyncModal,
					onClose: () => setShowSyncModal(false),
					user,
					driveConnected,
					devices,
					currentDeviceId,
					isOnline,
					syncing,
					keepLoggedIn,
					onToggleKeepLoggedIn: handleToggleKeepLoggedIn,
					onSignIn: () => void executeGoogleDriveSignIn(false),
					onSyncNow: handleSyncNow,
					onRemoveDevice: handleRemoveDevice
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 3562,
					columnNumber: 11
				}, this)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3561,
				columnNumber: 9
			}, this),
			isOwner && showTrafficModal && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
				fallback: null,
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(AdminTrafficModal, {
					open: showTrafficModal,
					onClose: () => setShowTrafficModal(false),
					accountEmail: user?.email || null
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 3582,
					columnNumber: 11
				}, this)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3581,
				columnNumber: 9
			}, this),
			showDonateModal && !isAirGapDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
				fallback: null,
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(SupportDonateModal, {
					open: showDonateModal,
					onClose: () => setShowDonateModal(false),
					defaultEmail: user?.email || null,
					defaultName: user?.displayName || null,
					promptReason: donatePromptReason,
					taskLabel: donateTaskLabel
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 3592,
					columnNumber: 11
				}, this)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3591,
				columnNumber: 9
			}, this),
			showDemoModal && !isAirGapDesktop && /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(import_react.Suspense, {
				fallback: null,
				children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DemoVideoModal, {
					open: showDemoModal,
					onClose: () => setShowDemoModal(false),
					onNavigateSection: (target) => {
						if (target === "ai-studio") setAiStudioMode("ocr-office");
						setShowDemoModal(false);
						navigateSection(target);
					}
				}, void 0, false, {
					fileName: _jsxFileName$1,
					lineNumber: 3605,
					columnNumber: 11
				}, this)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3604,
				columnNumber: 9
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ConfirmActionModal, {
				request: pendingConfirm?.request || null,
				busy: syncing,
				onConfirm: () => resolveConfirmation(true),
				onCancel: () => resolveConfirmation(false)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3617,
				columnNumber: 7
			}, this),
			/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DriveConnectModal, {
				open: showDriveConnectModal,
				isReconnect: Boolean(user),
				accountEmail: user?.email || null,
				keepLoggedIn,
				busy: signingIn,
				onToggleKeepLoggedIn: handleToggleKeepLoggedIn,
				onContinue: (forceChooser) => void executeGoogleDriveSignIn(Boolean(forceChooser)),
				onClose: () => setShowDriveConnectModal(false)
			}, void 0, false, {
				fileName: _jsxFileName$1,
				lineNumber: 3624,
				columnNumber: 7
			}, this)
		]
	}, void 0, true, {
		fileName: _jsxFileName$1,
		lineNumber: 2796,
		columnNumber: 5
	}, this);
}
function App() {
	return /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(ErrorBoundary, { children: /* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(DocFlowShell, {}, void 0, false, {
		fileName: _jsxFileName$1,
		lineNumber: 3641,
		columnNumber: 7
	}, this) }, void 0, false, {
		fileName: _jsxFileName$1,
		lineNumber: 3640,
		columnNumber: 5
	}, this);
}
// src/main.tsx
var _jsxFileName = "/app/applet/src/main.tsx";
if (typeof Promise.try !== "function") Promise.try = function(fn, ...args) {
	return new Promise((resolve) => resolve(fn(...args)));
};
if (typeof Uint8Array.prototype.toHex !== "function") Uint8Array.prototype.toHex = function() {
	let out = "";
	for (let i = 0; i < this.length; i++) out += this[i].toString(16).padStart(2, "0");
	return out;
};
initTheme();
initI18n();
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_dev_runtime.jsxDEV)(App, {}, void 0, false, {
	fileName: _jsxFileName,
	lineNumber: 42,
	columnNumber: 53
}, void 0));
export { Download as $, getDriveAccessToken as A, Search as B, getDocFlowNative as C, detectEditableRegionsWithGoogleAccount as D, isPdfEncrypted as E, Upload as F, Lock as G, RefreshCw as H, TriangleAlert as I, Highlighter as J, LayoutGrid as K, Trash2 as L, VolumeX as M, Volume2 as N, runGoogleAccountImageOcr as O, Usb as P, ExternalLink as Q, Sparkles as R, yieldToMainThread as S, encryptPdfOffline as T, Pencil as U, RotateCcw as V, PenTool as W, FolderOpen as X, HardDrive as Y, FileText as Z, loadLocalSystemFonts as _, MobileReaderAppMenu as a, BookOpen as at, supportsBrowserFileSystemAccess as b, signCmsDetachedWithUsbTokenBridge as c, DocFlowLogo as d, Copy as et, openDB as f, getCachedSystemFonts as g, getBrowserFileHandle as h, ThemeSelector as i, Camera as it, X as j, useAiScannerEngine as k, usbCertToDigitalIdentity as l, formatFileSizeMb as m, donations_exports as n, CloudUpload as nt, isWebUsbSupported as o, Award as ot, computeSafeRenderDpr as p, Info as q, LanguageSelector as r, CircleCheck as rt, signAttrsWithUsbTokenBridge as s, __vitePreload as t, Cloud as tt, useUsbTokenAutoDetect as u, releaseCanvasMemory as v, decryptPdfDocumentLosslessly as w, supportsLocalFontAccess as x, savePdfDirectInBrowser as y, ShieldCheck as z };
