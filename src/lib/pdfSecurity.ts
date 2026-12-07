import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
} from 'pdf-lib';

export interface PdfLockOptions {
  /** Password required to open/view the PDF. Can be empty if only setting permissions restrictions. */
  userPassword: string;
  /** Owner password to bypass permissions. Defaults to userPassword or a random strong key if empty. */
  ownerPassword?: string;
  permissions?: {
    allowPrint?: boolean;
    allowCopy?: boolean;
    allowModify?: boolean;
    allowAnnotate?: boolean;
  };
}

export interface PdfSecurityInfo {
  isEncrypted: boolean;
}

// Standard ISO 32000-1 §7.6.3.3 padding string (32 bytes)
const PDF_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

// --- Pure TypeScript RFC 1321 MD5 ---
function md5(input: Uint8Array): Uint8Array {
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array([
    0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee,
    0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be,
    0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa,
    0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed,
    0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c,
    0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05,
    0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039,
    0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1,
    0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391,
  ]);

  const origLen = input.length;
  const bitLen = origLen * 8;
  const padLen = ((56 - ((origLen + 1) % 64)) + 64) % 64;
  const totalLen = origLen + 1 + padLen + 8;
  const msg = new Uint8Array(totalLen);
  msg.set(input);
  msg[origLen] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(totalLen - 8, bitLen >>> 0, true);
  view.setUint32(totalLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F = 0;
      let g = 0;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      const sum = (A + F + K[i] + M[g]) >>> 0;
      const rot = ((sum << s[i]) | (sum >>> (32 - s[i]))) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + rot) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

// --- Pure TypeScript RC4 Stream Cipher ---
function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + key[i % key.length]) & 0xff;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }
  const out = new Uint8Array(data.length);
  let i = 0;
  j = 0;
  for (let k = 0; k < data.length; k++) {
    i = (i + 1) & 0xff;
    j = (j + S[i]) & 0xff;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
    const rnd = S[(S[i] + S[j]) & 0xff];
    out[k] = data[k] ^ rnd;
  }
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex.toUpperCase();
}

function padPassword(password: string): Uint8Array {
  const raw = new Uint8Array(password.length);
  for (let i = 0; i < password.length; i++) {
    raw[i] = password.charCodeAt(i) & 0xff;
  }
  const out = new Uint8Array(32);
  const take = Math.min(32, raw.length);
  out.set(raw.subarray(0, take), 0);
  if (take < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - take), take);
  }
  return out;
}

function buildPermissionsFlag(perms?: PdfLockOptions['permissions']): number {
  let p = 0xfffff0c0 >>> 0;
  if (perms?.allowPrint ?? true) {
    p |= 1 << 2;
    p |= 1 << 11;
  }
  if (perms?.allowModify ?? false) {
    p |= 1 << 3;
    p |= 1 << 10;
  }
  if (perms?.allowCopy ?? false) {
    p |= 1 << 4;
    p |= 1 << 9;
  }
  if (perms?.allowAnnotate ?? false) {
    p |= 1 << 5;
    p |= 1 << 8;
  }
  return p | 0;
}

function computeOwnerValue(userPwd: string, ownerPwd: string): Uint8Array {
  const paddedOwner = padPassword(ownerPwd || userPwd);
  let hash = md5(paddedOwner);
  for (let i = 0; i < 50; i++) {
    hash = md5(hash);
  }
  const rc4Key = hash.subarray(0, 16);
  let encrypted = rc4(rc4Key, padPassword(userPwd));
  for (let i = 1; i <= 19; i++) {
    const iterKey = new Uint8Array(16);
    for (let j = 0; j < 16; j++) iterKey[j] = rc4Key[j] ^ i;
    encrypted = rc4(iterKey, encrypted);
  }
  return encrypted;
}

function computeEncryptionKey(
  userPwd: string,
  ownerValue: Uint8Array,
  permissions: number,
  fileId: Uint8Array,
): Uint8Array {
  const pBytes = new Uint8Array(4);
  const pView = new DataView(pBytes.buffer);
  pView.setInt32(0, permissions, true);

  let hash = md5(concatBytes(padPassword(userPwd), ownerValue, pBytes, fileId));
  for (let i = 0; i < 50; i++) {
    hash = md5(hash.subarray(0, 16));
  }
  return hash.subarray(0, 16);
}

function computeUserValue(encKey: Uint8Array, fileId: Uint8Array): Uint8Array {
  let hash = md5(concatBytes(PDF_PADDING, fileId));
  let encrypted = rc4(encKey, hash);
  for (let i = 1; i <= 19; i++) {
    const iterKey = new Uint8Array(encKey.length);
    for (let j = 0; j < encKey.length; j++) iterKey[j] = encKey[j] ^ i;
    encrypted = rc4(iterKey, encrypted);
  }
  const out = new Uint8Array(32);
  out.set(encrypted, 0);
  out.set(PDF_PADDING.subarray(0, 16), 16);
  return out;
}

function computeObjectKey(encKey: Uint8Array, objNum: number, genNum: number): Uint8Array {
  const extra = new Uint8Array([
    objNum & 0xff,
    (objNum >>> 8) & 0xff,
    (objNum >>> 16) & 0xff,
    genNum & 0xff,
    (genNum >>> 8) & 0xff,
  ]);
  const digest = md5(concatBytes(encKey, extra));
  return digest.subarray(0, Math.min(encKey.length + 5, 16));
}

function encryptPdfObjectInPlace(
  obj: PDFObject,
  objKey: Uint8Array,
  skipDict?: PDFDict,
): PDFObject {
  if (obj === skipDict) return obj;

  if (obj instanceof PDFString) {
    const plain = obj.asBytes();
    const cipher = rc4(objKey, plain);
    return PDFHexString.of(bytesToHex(cipher));
  }
  if (obj instanceof PDFHexString) {
    const plain = obj.asBytes();
    const cipher = rc4(objKey, plain);
    return PDFHexString.of(bytesToHex(cipher));
  }
  if (obj instanceof PDFStream) {
    obj.updateDict();
    const encryptedContents = rc4(objKey, obj.getContents());
    obj.dict.set(PDFName.of('Length'), PDFNumber.of(encryptedContents.length));
    for (const [k, v] of obj.dict.entries()) {
      const replaced = encryptPdfObjectInPlace(v, objKey, skipDict);
      if (replaced !== v) {
        obj.dict.set(k, replaced);
      }
    }
    return PDFRawStream.of(obj.dict, encryptedContents);
  }
  if (obj instanceof PDFArray) {
    for (let i = 0; i < obj.size(); i++) {
      const item = obj.get(i);
      const replaced = encryptPdfObjectInPlace(item, objKey, skipDict);
      if (replaced !== item) {
        obj.set(i, replaced);
      }
    }
    return obj;
  }
  if (obj instanceof PDFDict) {
    for (const [k, v] of obj.entries()) {
      const replaced = encryptPdfObjectInPlace(v, objKey, skipDict);
      if (replaced !== v) {
        obj.set(k, replaced);
      }
    }
    return obj;
  }
  return obj;
}

/**
 * Encrypts a PDF 100% offline using ISO 32000-1 Standard Security Handler (V=2, R=3, 128-bit RC4).
 * Compatible with Adobe Acrobat Reader, Chrome, Edge, Firefox, Preview, and PDF.js.
 */
export async function encryptPdfOffline(
  pdfBytes: Uint8Array,
  options: PdfLockOptions,
): Promise<Uint8Array> {
  const userPassword = options.userPassword ?? '';
  const ownerPassword =
    options.ownerPassword && options.ownerPassword.trim().length > 0
      ? options.ownerPassword
      : userPassword || `DocFlowOwner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  if (!userPassword && !options.ownerPassword) {
    throw new Error('Enter a password to lock this PDF.');
  }

  if (isPdfEncrypted(pdfBytes)) {
    throw new Error('This PDF is already password-protected.');
  }

  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const fileId = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(fileId);
  } else {
    for (let i = 0; i < 16; i++) fileId[i] = Math.floor(Math.random() * 256);
  }

  const permissions = buildPermissionsFlag(options.permissions);
  const ownerValue = computeOwnerValue(userPassword, ownerPassword);
  const encKey = computeEncryptionKey(userPassword, ownerValue, permissions, fileId);
  const userValue = computeUserValue(encKey, fileId);

  const encryptDict = context.obj({
    Filter: PDFName.of('Standard'),
    V: PDFNumber.of(2),
    R: PDFNumber.of(3),
    Length: PDFNumber.of(128),
    P: PDFNumber.of(permissions),
    O: PDFHexString.of(bytesToHex(ownerValue)),
    U: PDFHexString.of(bytesToHex(userValue)),
  });
  const encryptRef: PDFRef = context.register(encryptDict);

  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (ref === encryptRef || object === encryptDict) continue;
    const objKey = computeObjectKey(encKey, ref.objectNumber, ref.generationNumber);
    const updated = encryptPdfObjectInPlace(object, objKey, encryptDict);
    if (updated !== object) {
      context.assign(ref, updated);
    }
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
export function isPdfEncrypted(pdfBytes: Uint8Array): boolean {
  if (!pdfBytes || pdfBytes.length < 32) return false;
  const decoder = new TextDecoder('latin1');
  const tailStart = Math.max(0, pdfBytes.length - 16384);
  const tail = decoder.decode(pdfBytes.subarray(tailStart));
  if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(tail) || /\/Encrypt\s*<</.test(tail)) {
    return true;
  }
  const head = decoder.decode(pdfBytes.subarray(0, Math.min(8192, pdfBytes.length)));
  return /\/Encrypt\s+\d+\s+\d+\s+R/.test(head);
}
