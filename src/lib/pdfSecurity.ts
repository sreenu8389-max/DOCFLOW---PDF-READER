import {
  PDFArray,
  PDFBool,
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
  /** Existing password if re-locking an already-encrypted PDF. */
  existingPassword?: string;
  permissions?: {
    allowPrint?: boolean;
    allowCopy?: boolean;
    allowModify?: boolean;
    allowAnnotate?: boolean;
  };
}

/**
 * Checks whether raw bytes contain a `%PDF-` header within the first 1024 bytes
 * (per ISO 32000-1 Implementation Note 13).
 */
export function findPdfHeaderOffset(bytes: Uint8Array): number {
  if (!bytes || bytes.length < 8) return -1;
  const limit = Math.min(bytes.length - 5, 1024);
  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return i;
    }
  }
  return -1;
}

export function hasValidPdfHeader(bytes: Uint8Array): boolean {
  return findPdfHeaderOffset(bytes) >= 0;
}

/**
 * Strips any leading garbage / BOM bytes before `%PDF-` so strict parsers like pdf-lib can load the file.
 */
export function stripLeadingPdfJunk(bytes: Uint8Array): Uint8Array {
  const offset = findPdfHeaderOffset(bytes);
  if (offset > 0) {
    return bytes.subarray(offset);
  }
  return bytes;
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

function computeObjectKey(
  encKey: Uint8Array,
  objNum: number,
  genNum: number,
  isAes = false,
): Uint8Array {
  const extra = isAes
    ? new Uint8Array([
        objNum & 0xff,
        (objNum >>> 8) & 0xff,
        (objNum >>> 16) & 0xff,
        genNum & 0xff,
        (genNum >>> 8) & 0xff,
        0x73,
        0x41,
        0x6c,
        0x54, // "sAlT" per ISO 32000-1 §7.6.2 Algorithm 1
      ])
    : new Uint8Array([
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
      : userPassword || `123PDFWORLDOwner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  if (!userPassword && !options.ownerPassword) {
    throw new Error('Enter a password to lock this PDF.');
  }

  const normalizedBytes = stripLeadingPdfJunk(pdfBytes);
  let pdfDoc: PDFDocument;
  if (isPdfEncrypted(normalizedBytes)) {
    const decrypted = await decryptPdfDocumentLosslessly(
      normalizedBytes,
      options.existingPassword ?? '',
    );
    if (!decrypted) {
      throw new Error(
        'This PDF is already password-protected. Unlock it first before setting a new password.',
      );
    }
    pdfDoc = decrypted;
  } else {
    pdfDoc = await PDFDocument.load(normalizedBytes, { updateMetadata: false });
  }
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

type PdfCipherKind = 'rc4' | 'aes128' | 'none';

function padPasswordBytes(raw: Uint8Array): Uint8Array {
  const out = new Uint8Array(32);
  const take = Math.min(32, raw.length);
  out.set(raw.subarray(0, take), 0);
  if (take < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - take), take);
  }
  return out;
}

function bytesEqualPrefix(a: Uint8Array, b: Uint8Array, length: number): boolean {
  if (a.length < length || b.length < length) return false;
  for (let i = 0; i < length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function containsAsciiToken(haystack: Uint8Array, token: string): boolean {
  const len = token.length;
  if (len === 0 || haystack.length < len) return false;
  const first = token.charCodeAt(0);
  outer: for (let i = 0; i <= haystack.length - len; i++) {
    if (haystack[i] !== first) continue;
    for (let j = 1; j < len; j++) {
      if (haystack[i + j] !== token.charCodeAt(j)) continue outer;
    }
    return true;
  }
  return false;
}

function computeEncryptionKeyV1to4(
  userPwdBytes: Uint8Array,
  ownerValue: Uint8Array,
  permissions: number,
  fileId: Uint8Array,
  revision: number,
  keyByteLen: number,
  encryptMetadata: boolean,
): Uint8Array {
  const pBytes = new Uint8Array(4);
  new DataView(pBytes.buffer).setInt32(0, permissions, true);
  const parts: Uint8Array[] = [padPasswordBytes(userPwdBytes), ownerValue, pBytes, fileId];
  if (revision >= 4 && !encryptMetadata) {
    parts.push(new Uint8Array([0xff, 0xff, 0xff, 0xff]));
  }
  let hash = md5(concatBytes(...parts));
  if (revision >= 3) {
    for (let i = 0; i < 50; i++) {
      hash = md5(hash.subarray(0, keyByteLen));
    }
  }
  return hash.subarray(0, keyByteLen);
}

function verifyUserEncryptionKey(
  encKey: Uint8Array,
  fileId: Uint8Array,
  revision: number,
  expectedU: Uint8Array,
): boolean {
  if (revision === 2) {
    const computed = rc4(encKey, PDF_PADDING);
    return bytesEqualPrefix(computed, expectedU, 32);
  }
  if (revision === 3 || revision === 4) {
    const computed = computeUserValue(encKey, fileId);
    return bytesEqualPrefix(computed, expectedU, 16);
  }
  return false;
}

function recoverUserPwdFromOwner(
  ownerPwd: string,
  ownerValue: Uint8Array,
  revision: number,
  keyByteLen: number,
): Uint8Array {
  let hash = md5(padPassword(ownerPwd));
  if (revision >= 3) {
    for (let i = 0; i < 50; i++) {
      hash = md5(hash);
    }
  }
  const rc4Key = hash.subarray(0, keyByteLen);
  if (revision === 2) {
    return rc4(rc4Key, ownerValue);
  }
  let data: Uint8Array = ownerValue;
  for (let i = 19; i >= 0; i--) {
    const iterKey = new Uint8Array(keyByteLen);
    for (let j = 0; j < keyByteLen; j++) iterKey[j] = rc4Key[j] ^ i;
    data = rc4(iterKey, data);
  }
  return data;
}

async function aes128CbcDecrypt(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  if (data.length < 16) return new Uint8Array(0);
  const iv = data.slice(0, 16);
  const cipher = data.slice(16);
  if (cipher.length === 0) return new Uint8Array(0);
  if (cipher.length % 16 !== 0) {
    throw new Error('Invalid AES-CBC ciphertext block length.');
  }
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.slice(),
    { name: 'AES-CBC' },
    false,
    ['decrypt'],
  );
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, cryptoKey, cipher);
  return new Uint8Array(plainBuf);
}

function resolveV4Cipher(
  context: PDFDocument['context'],
  encryptDict: PDFDict,
  fieldName: 'StmF' | 'StrF',
): { cipher: PdfCipherKind; keyByteLen?: number } | null {
  const filterNameObj = encryptDict.lookup(PDFName.of(fieldName));
  const filterName = filterNameObj instanceof PDFName ? filterNameObj.decodeText() : 'Identity';
  if (filterName === 'Identity') {
    return { cipher: 'none' };
  }
  const cfDict = encryptDict.lookup(PDFName.of('CF'));
  if (!(cfDict instanceof PDFDict)) return null;
  const entry = cfDict.lookup(PDFName.of(filterName));
  if (!(entry instanceof PDFDict)) return null;
  const cfmObj = entry.lookup(PDFName.of('CFM'));
  const cfm = cfmObj instanceof PDFName ? cfmObj.decodeText() : 'None';
  const lenObj = entry.lookup(PDFName.of('Length'));
  const entryLen = lenObj instanceof PDFNumber ? lenObj.asNumber() : undefined;
  const keyByteLen =
    entryLen !== undefined ? (entryLen > 32 ? Math.floor(entryLen / 8) : entryLen) : undefined;
  if (cfm === 'None') return { cipher: 'none', keyByteLen };
  if (cfm === 'V2') return { cipher: 'rc4', keyByteLen };
  if (cfm === 'AESV2') return { cipher: 'aes128', keyByteLen };
  return null;
}

function isIdentityCryptStream(dict: PDFDict, context: PDFDocument['context']): boolean {
  const filter = dict.lookup(PDFName.of('Filter'));
  const isCrypt =
    (filter instanceof PDFName && filter.decodeText() === 'Crypt') ||
    (filter instanceof PDFArray &&
      filter.size() > 0 &&
      context.lookup(filter.get(0)) instanceof PDFName &&
      (context.lookup(filter.get(0)) as PDFName).decodeText() === 'Crypt');
  if (!isCrypt) return false;
  const parms = dict.lookup(PDFName.of('DecodeParms'));
  const firstParm =
    parms instanceof PDFArray && parms.size() > 0 ? context.lookup(parms.get(0)) : parms;
  if (!(firstParm instanceof PDFDict)) return true;
  const nameObj = firstParm.lookup(PDFName.of('Name'));
  return !(nameObj instanceof PDFName) || nameObj.decodeText() === 'Identity';
}

async function decryptBytesWithCipher(
  cipher: PdfCipherKind,
  key: Uint8Array,
  data: Uint8Array,
): Promise<Uint8Array> {
  if (cipher === 'none' || data.length === 0) return data;
  if (cipher === 'rc4') return rc4(key, data);
  return aes128CbcDecrypt(key, data);
}

async function decryptPdfObjectInPlace(
  obj: PDFObject,
  context: PDFDocument['context'],
  streamKey: Uint8Array,
  stringKey: Uint8Array,
  streamCipher: PdfCipherKind,
  stringCipher: PdfCipherKind,
  encryptMetadata: boolean,
  skipDict?: PDFDict,
): Promise<PDFObject> {
  if (obj === skipDict) return obj;

  if (obj instanceof PDFString || obj instanceof PDFHexString) {
    if (stringCipher === 'none') return obj;
    const cipherBytes = obj.asBytes();
    const plain = await decryptBytesWithCipher(stringCipher, stringKey, cipherBytes);
    return PDFHexString.of(bytesToHex(plain));
  }

  if (obj instanceof PDFStream) {
    const typeObj = obj.dict.lookup(PDFName.of('Type'));
    const typeName = typeObj instanceof PDFName ? typeObj.decodeText() : '';
    if (typeName === 'XRef') {
      // Cross-reference streams are never encrypted per ISO 32000-1 §7.5.8.2
      return obj;
    }

    const skipStreamBytes =
      streamCipher === 'none' ||
      (typeName === 'Metadata' && !encryptMetadata) ||
      isIdentityCryptStream(obj.dict, context);

    const rawContents = obj.getContents();
    const decryptedContents = skipStreamBytes
      ? rawContents
      : await decryptBytesWithCipher(streamCipher, streamKey, rawContents);

    if (!skipStreamBytes) {
      obj.dict.set(PDFName.of('Length'), PDFNumber.of(decryptedContents.length));
    }

    for (const [k, v] of obj.dict.entries()) {
      const replaced = await decryptPdfObjectInPlace(
        v,
        context,
        streamKey,
        stringKey,
        streamCipher,
        stringCipher,
        encryptMetadata,
        skipDict,
      );
      if (replaced !== v) {
        obj.dict.set(k, replaced);
      }
    }

    return skipStreamBytes ? obj : PDFRawStream.of(obj.dict, decryptedContents);
  }

  if (obj instanceof PDFArray) {
    for (let i = 0; i < obj.size(); i++) {
      const item = obj.get(i);
      const replaced = await decryptPdfObjectInPlace(
        item,
        context,
        streamKey,
        stringKey,
        streamCipher,
        stringCipher,
        encryptMetadata,
        skipDict,
      );
      if (replaced !== item) {
        obj.set(i, replaced);
      }
    }
    return obj;
  }

  if (obj instanceof PDFDict) {
    for (const [k, v] of obj.entries()) {
      const replaced = await decryptPdfObjectInPlace(
        v,
        context,
        streamKey,
        stringKey,
        streamCipher,
        stringCipher,
        encryptMetadata,
        skipDict,
      );
      if (replaced !== v) {
        obj.set(k, replaced);
      }
    }
    return obj;
  }

  return obj;
}

function hasValidZlibHeader(data: Uint8Array): boolean {
  if (data.length < 2) return true;
  const cmf = data[0];
  const flg = data[1];
  const cm = cmf & 0x0f;
  const cinfo = cmf >> 4;
  return cm === 8 && cinfo <= 7 && (((cmf << 8) | flg) % 31 === 0);
}

function isPrimaryFlateStream(dict: PDFDict, context: PDFDocument['context']): boolean {
  const filter = dict.lookup(PDFName.of('Filter'));
  if (filter instanceof PDFName) {
    return filter.decodeText() === 'FlateDecode';
  }
  if (filter instanceof PDFArray && filter.size() > 0) {
    const first = context.lookup(filter.get(0));
    return first instanceof PDFName && first.decodeText() === 'FlateDecode';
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
export async function decryptPdfDocumentLosslessly(
  pdfBytes: Uint8Array,
  password = '',
): Promise<PDFDocument | null> {
  if (!pdfBytes || pdfBytes.length < 8) return null;
  const normalizedBytes = stripLeadingPdfJunk(pdfBytes);

  let pdfDoc: PDFDocument;
  try {
    pdfDoc = await PDFDocument.load(normalizedBytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    return null;
  }

  const context = pdfDoc.context;
  const encryptEntry = context.trailerInfo.Encrypt;
  if (!pdfDoc.isEncrypted && !encryptEntry) {
    return pdfDoc;
  }

  // Encrypted PDF 1.5+ object streams (/ObjStm) cannot be cleanly decompressed by pdf-lib before decryption
  if (containsAsciiToken(normalizedBytes, '/ObjStm')) {
    return null;
  }

  const encryptDict = encryptEntry ? context.lookup(encryptEntry) : undefined;
  if (!(encryptDict instanceof PDFDict)) {
    return null;
  }

  const filterObj = encryptDict.lookup(PDFName.of('Filter'));
  if (!(filterObj instanceof PDFName) || filterObj.decodeText() !== 'Standard') {
    return null;
  }

  const vObj = encryptDict.lookup(PDFName.of('V'));
  const rObj = encryptDict.lookup(PDFName.of('R'));
  const pObj = encryptDict.lookup(PDFName.of('P'));
  const oObj = encryptDict.lookup(PDFName.of('O'));
  const uObj = encryptDict.lookup(PDFName.of('U'));
  if (
    !(vObj instanceof PDFNumber) ||
    !(rObj instanceof PDFNumber) ||
    !(pObj instanceof PDFNumber) ||
    !(oObj instanceof PDFString || oObj instanceof PDFHexString) ||
    !(uObj instanceof PDFString || uObj instanceof PDFHexString)
  ) {
    return null;
  }

  const V = vObj.asNumber();
  const R = rObj.asNumber();
  if ((V !== 1 && V !== 2 && V !== 4) || (R !== 2 && R !== 3 && R !== 4)) {
    return null;
  }

  let streamCipher: PdfCipherKind = 'rc4';
  let stringCipher: PdfCipherKind = 'rc4';
  const lengthObj = encryptDict.lookup(PDFName.of('Length'));
  let keyBits = V === 1 ? 40 : lengthObj instanceof PDFNumber ? lengthObj.asNumber() : 40;

  if (V === 4) {
    const stmRes = resolveV4Cipher(context, encryptDict, 'StmF');
    const strRes = resolveV4Cipher(context, encryptDict, 'StrF');
    if (!stmRes || !strRes) return null;
    streamCipher = stmRes.cipher;
    stringCipher = strRes.cipher;
    const cfBytes = stmRes.keyByteLen ?? strRes.keyByteLen;
    if (cfBytes && cfBytes >= 5 && cfBytes <= 16) {
      keyBits = cfBytes * 8;
    } else if (keyBits < 40) {
      keyBits = 128;
    }
  }

  const keyByteLen = Math.max(5, Math.min(16, Math.floor(keyBits / 8)));
  const permissions = pObj.asNumber();
  const ownerValue = oObj.asBytes();
  const userValue = uObj.asBytes();
  if (ownerValue.length < 32 || userValue.length < 32) {
    return null;
  }

  const encMetaObj = encryptDict.lookup(PDFName.of('EncryptMetadata'));
  const encryptMetadata = encMetaObj instanceof PDFBool ? encMetaObj.asBoolean() : true;

  let fileId: Uint8Array = new Uint8Array(0);
  const idEntry = context.trailerInfo.ID;
  const idArray = idEntry ? context.lookup(idEntry) : undefined;
  if (idArray instanceof PDFArray && idArray.size() > 0) {
    const firstId = context.lookup(idArray.get(0));
    if (firstId instanceof PDFString || firstId instanceof PDFHexString) {
      fileId = firstId.asBytes();
    }
  }

  const rawPwdBytes = new Uint8Array(password.length);
  for (let i = 0; i < password.length; i++) {
    rawPwdBytes[i] = password.charCodeAt(i) & 0xff;
  }

  let encKey = computeEncryptionKeyV1to4(
    rawPwdBytes,
    ownerValue.subarray(0, 32),
    permissions,
    fileId,
    R,
    keyByteLen,
    encryptMetadata,
  );

  if (!verifyUserEncryptionKey(encKey, fileId, R, userValue.subarray(0, 32))) {
    if (password.length > 0) {
      const recoveredUser = recoverUserPwdFromOwner(
        password,
        ownerValue.subarray(0, 32),
        R,
        keyByteLen,
      );
      encKey = computeEncryptionKeyV1to4(
        recoveredUser,
        ownerValue.subarray(0, 32),
        permissions,
        fileId,
        R,
        keyByteLen,
        encryptMetadata,
      );
      if (!verifyUserEncryptionKey(encKey, fileId, R, userValue.subarray(0, 32))) {
        return null;
      }
    } else {
      return null;
    }
  }

  try {
    for (const [ref, object] of context.enumerateIndirectObjects()) {
      if (ref === encryptEntry || object === encryptDict) continue;
      const streamKey = computeObjectKey(
        encKey,
        ref.objectNumber,
        ref.generationNumber,
        streamCipher === 'aes128',
      );
      const stringKey = computeObjectKey(
        encKey,
        ref.objectNumber,
        ref.generationNumber,
        stringCipher === 'aes128',
      );
      const updated = await decryptPdfObjectInPlace(
        object,
        context,
        streamKey,
        stringKey,
        streamCipher,
        stringCipher,
        encryptMetadata,
        encryptDict,
      );
      if (updated !== object) {
        // Post-decryption integrity guard: if a FlateDecode stream doesn't start with a valid
        // RFC 1950 zlib header after decryption, abort lossless path so PDF.js fallback runs
        // instead of ever risking blank or garbled output pages.
        if (updated instanceof PDFStream && isPrimaryFlateStream(updated.dict, context)) {
          const decryptedBody = updated.getContents();
          if (decryptedBody.length >= 2 && !hasValidZlibHeader(decryptedBody)) {
            return null;
          }
        }
        context.assign(ref, updated);
      }
    }

    delete context.trailerInfo.Encrypt;
    if (encryptEntry instanceof PDFRef) {
      context.delete(encryptEntry);
    }
    const cleanBytes = await pdfDoc.save({ useObjectStreams: false });
    return await PDFDocument.load(cleanBytes, { updateMetadata: false });
  } catch {
    return null;
  }
}
