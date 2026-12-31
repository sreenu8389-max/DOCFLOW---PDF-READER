import { openDB, type IDBPDatabase } from 'idb';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFString,
} from 'pdf-lib';
import { loadReadablePdfDocument } from './pdfEngine';

export interface StoredDigitalIdentity {
  id: string;
  commonName: string;
  email: string;
  organization: string;
  country: string;
  issuerName: string;
  serialHex: string;
  fingerprintSha256: string;
  validFromIso: string;
  validToIso: string;
  source: 'self-signed' | 'imported-pem' | 'imported-p12' | 'usb-token';
  certDerB64: string;
  privateKeyPkcs8B64: string;
  createdAtMs: number;
}

export interface UsbTokenSigningMeta {
  thumbprint: string;
  tokenLabel: string;
  providerName: string;
  isHardwareToken: boolean;
  pin?: string;
  slotId?: string;
  keyId?: string;
}

export interface CertificateSigningRequest {
  identity: StoredDigitalIdentity;
  reason: string;
  location: string;
  signedAtIso: string;
  pageNumber?: number;
  usbTokenMeta?: UsbTokenSigningMeta;
  /** Optional target AcroForm signature field name (e.g. from PDF Forms) */
  targetFieldName?: string;
  /** Optional normalized 0..1 page box (top-left origin) to place the signature widget */
  rectNorm?: { x: number; y: number; width: number; height: number };
}

export interface DetectedPdfSignature {
  signerName: string;
  reason: string;
  location: string;
  signedDate: string;
  subFilter: string;
  byteRangeValid: boolean;
}

// ============================================================================
// Pure TypeScript ASN.1 DER Encoder & Minimal Parser (RFC 5280 / RFC 5652)
// ============================================================================

function concatU8(...parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function encodeDerLength(len: number): Uint8Array {
  if (len < 0x80) return new Uint8Array([len]);
  const bytes: number[] = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>>= 8;
  }
  return new Uint8Array([0x80 | bytes.length, ...bytes]);
}

function derTag(tag: number, content: Uint8Array): Uint8Array {
  return concatU8(new Uint8Array([tag]), encodeDerLength(content.length), content);
}

function derSeq(...items: Uint8Array[]): Uint8Array {
  return derTag(0x30, concatU8(...items));
}

function derSet(...items: Uint8Array[]): Uint8Array {
  const sorted = [...items].sort((a, b) => {
    const m = Math.min(a.length, b.length);
    for (let i = 0; i < m; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return a.length - b.length;
  });
  return derTag(0x31, concatU8(...sorted));
}

function derInt(num: number): Uint8Array {
  if (num === 0) return derTag(0x02, new Uint8Array([0]));
  const bytes: number[] = [];
  let n = num;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>>= 8;
  }
  if (bytes[0] & 0x80) bytes.unshift(0x00);
  return derTag(0x02, new Uint8Array(bytes));
}

function derIntBytes(raw: Uint8Array): Uint8Array {
  let start = 0;
  while (start < raw.length - 1 && raw[start] === 0) start++;
  const sliced = raw.subarray(start);
  if (sliced[0] & 0x80) {
    return derTag(0x02, concatU8(new Uint8Array([0x00]), sliced));
  }
  return derTag(0x02, sliced);
}

function derOctetString(bytes: Uint8Array): Uint8Array {
  return derTag(0x04, bytes);
}

function derBitString(bytes: Uint8Array): Uint8Array {
  return derTag(0x03, concatU8(new Uint8Array([0x00]), bytes));
}

function derNull(): Uint8Array {
  return new Uint8Array([0x05, 0x00]);
}

function derOid(oid: string): Uint8Array {
  const parts = oid.split('.').map((p) => parseInt(p, 10));
  const out: number[] = [parts[0] * 40 + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let val = parts[i];
    if (val === 0) {
      out.push(0);
      continue;
    }
    const enc: number[] = [];
    while (val > 0) {
      enc.unshift(val & 0x7f);
      val >>>= 7;
    }
    for (let j = 0; j < enc.length - 1; j++) {
      enc[j] |= 0x80;
    }
    out.push(...enc);
  }
  return derTag(0x06, new Uint8Array(out));
}

function derUtf8(str: string): Uint8Array {
  return derTag(0x0c, new TextEncoder().encode(str));
}

function derPrintable(str: string): Uint8Array {
  const clean = str.replace(/[^A-Za-z0-9 '()+,-./:=?]/g, ' ');
  return derTag(0x13, new TextEncoder().encode(clean));
}

function derIa5(str: string): Uint8Array {
  return derTag(0x16, new TextEncoder().encode(str));
}

function derUtcTime(date: Date): Uint8Array {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yy = String(date.getUTCFullYear()).slice(-2);
  const s =
    yy +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z';
  return derTag(0x17, new TextEncoder().encode(s));
}

function derContext(tagNum: number, content: Uint8Array, constructed = true): Uint8Array {
  return derTag((constructed ? 0xa0 : 0x80) | tagNum, content);
}

// Common OIDs
const OID_RSA_ENCRYPTION = '1.2.840.113549.1.1.1';
const OID_SHA256_WITH_RSA = '1.2.840.113549.1.1.11';
const OID_SHA256 = '2.16.840.1.101.3.4.2.1';
const OID_CMS_DATA = '1.2.840.113549.1.7.1';
const OID_CMS_SIGNED_DATA = '1.2.840.113549.1.7.2';
const OID_CMS_ENCRYPTED_DATA = '1.2.840.113549.1.7.6';
const OID_ATTR_CONTENT_TYPE = '1.2.840.113549.1.9.3';
const OID_ATTR_MESSAGE_DIGEST = '1.2.840.113549.1.9.4';
const OID_ATTR_SIGNING_TIME = '1.2.840.113549.1.9.5';
const OID_CN = '2.5.4.3';
const OID_COUNTRY = '2.5.4.6';
const OID_ORG = '2.5.4.10';
const OID_EMAIL = '1.2.840.113549.1.9.1';
const OID_KEY_USAGE = '2.5.29.15';
const OID_BASIC_CONSTRAINTS = '2.5.29.19';
const OID_PBES2 = '1.2.840.113549.1.5.13';
const OID_PBKDF2 = '1.2.840.113549.1.5.12';
const OID_HMAC_SHA1 = '1.2.840.113549.2.7';
const OID_HMAC_SHA256 = '1.2.840.113549.2.9';
const OID_HMAC_SHA384 = '1.2.840.113549.2.10';
const OID_HMAC_SHA512 = '1.2.840.113549.2.11';
const OID_AES128_CBC = '2.16.840.1.101.3.4.1.2';
const OID_AES256_CBC = '2.16.840.1.101.3.4.1.42';
const OID_PKCS12_KEY_BAG = '1.2.840.113549.1.12.10.1.1';
const OID_PKCS12_SHROUDED_KEY_BAG = '1.2.840.113549.1.12.10.1.2';
const OID_PKCS12_CERT_BAG = '1.2.840.113549.1.12.10.1.3';

// --- ASN.1 BER/DER Parser ---
interface Asn1Node {
  tag: number;
  start: number;
  headerLen: number;
  length: number;
  end: number;
  value: Uint8Array;
  raw: Uint8Array;
  children: Asn1Node[];
}

function parseAsn1(bytes: Uint8Array, offset = 0): Asn1Node {
  if (offset >= bytes.length) {
    throw new Error('Unexpected end of ASN.1 data');
  }
  const start = offset;
  const tag = bytes[offset++];
  const lenByte = bytes[offset++];
  let length = 0;
  let indefinite = false;
  if (lenByte === 0x80) {
    indefinite = true;
  } else if (lenByte < 0x80) {
    length = lenByte;
  } else {
    const numOctets = lenByte & 0x7f;
    for (let i = 0; i < numOctets; i++) {
      length = (length << 8) | bytes[offset++];
    }
  }
  const headerLen = offset - start;
  const constructed = (tag & 0x20) !== 0;
  const children: Asn1Node[] = [];

  if (indefinite) {
    let cursor = offset;
    while (cursor + 1 < bytes.length && !(bytes[cursor] === 0x00 && bytes[cursor + 1] === 0x00)) {
      const child = parseAsn1(bytes, cursor);
      children.push(child);
      cursor = child.end;
    }
    const value = bytes.subarray(offset, cursor);
    const end = Math.min(bytes.length, cursor + 2);
    return {
      tag,
      start,
      headerLen,
      length: value.length,
      end,
      value,
      raw: bytes.subarray(start, end),
      children,
    };
  }

  const end = Math.min(bytes.length, offset + length);
  const value = bytes.subarray(offset, end);
  if (constructed) {
    let cursor = offset;
    while (cursor < end) {
      const child = parseAsn1(bytes, cursor);
      children.push(child);
      if (child.end <= cursor) break;
      cursor = child.end;
    }
  }
  return {
    tag,
    start,
    headerLen,
    length,
    end,
    value,
    raw: bytes.subarray(start, end),
    children,
  };
}

function decodeOid(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const first = Math.floor(bytes[0] / 40);
  const second = bytes[0] % 40;
  const out = [first, second];
  let acc = 0;
  for (let i = 1; i < bytes.length; i++) {
    acc = (acc << 7) | (bytes[i] & 0x7f);
    if ((bytes[i] & 0x80) === 0) {
      out.push(acc);
      acc = 0;
    }
  }
  return out.join('.');
}

function collectOctetBytes(node: Asn1Node): Uint8Array {
  if (node.tag === 0x04) return node.value;
  if (node.tag === 0x24 && node.children.length > 0) {
    return concatU8(...node.children.map(collectOctetBytes));
  }
  return node.value;
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(bytes: Uint8Array, sep = ''): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(sep);
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const buf = await crypto.subtle.digest('SHA-256', copy.buffer);
  return new Uint8Array(buf);
}

// ============================================================================
// X.509 Certificate Metadata Extraction & Generation
// ============================================================================

interface ParsedX509Info {
  commonName: string;
  email: string;
  organization: string;
  country: string;
  issuerName: string;
  serialRaw: Uint8Array;
  serialHex: string;
  issuerDer: Uint8Array;
  validFromIso: string;
  validToIso: string;
}

function extractDnFields(dnNode: Asn1Node): Record<string, string> {
  const result: Record<string, string> = {};
  const decoder = new TextDecoder('utf-8');
  for (const rdnSet of dnNode.children) {
    for (const atv of rdnSet.children) {
      if (atv.children.length >= 2 && atv.children[0].tag === 0x06) {
        const oid = decodeOid(atv.children[0].value);
        const val = decoder.decode(atv.children[1].value).trim();
        if (oid === OID_CN) result.CN = val;
        else if (oid === OID_ORG) result.O = val;
        else if (oid === OID_COUNTRY) result.C = val;
        else if (oid === OID_EMAIL) result.E = val;
      }
    }
  }
  return result;
}

function parseAsn1Time(node: Asn1Node): string {
  const raw = new TextDecoder('ascii').decode(node.value);
  try {
    if (node.tag === 0x17 && raw.length >= 12) {
      const yy = parseInt(raw.slice(0, 2), 10);
      const year = yy >= 50 ? 1900 + yy : 2000 + yy;
      return new Date(
        Date.UTC(
          year,
          parseInt(raw.slice(2, 4), 10) - 1,
          parseInt(raw.slice(4, 6), 10),
          parseInt(raw.slice(6, 8), 10),
          parseInt(raw.slice(8, 10), 10),
          parseInt(raw.slice(10, 12), 10),
        ),
      ).toISOString();
    }
    if (node.tag === 0x18 && raw.length >= 14) {
      return new Date(
        Date.UTC(
          parseInt(raw.slice(0, 4), 10),
          parseInt(raw.slice(4, 6), 10) - 1,
          parseInt(raw.slice(6, 8), 10),
          parseInt(raw.slice(8, 10), 10),
          parseInt(raw.slice(10, 12), 10),
          parseInt(raw.slice(12, 14), 10),
        ),
      ).toISOString();
    }
  } catch {
    // fallback
  }
  return new Date().toISOString();
}

export function parseX509CertificateDer(certDer: Uint8Array): ParsedX509Info {
  const root = parseAsn1(certDer);
  const tbs = root.children[0];
  if (!tbs || tbs.tag !== 0x30) {
    throw new Error('Invalid X.509 certificate structure.');
  }
  let idx = 0;
  if (tbs.children[0]?.tag === 0xa0) idx++;
  const serialNode = tbs.children[idx++];
  idx++; // signature algorithm
  const issuerNode = tbs.children[idx++];
  const validityNode = tbs.children[idx++];
  const subjectNode = tbs.children[idx++];

  const issuerFields = extractDnFields(issuerNode);
  const subjectFields = extractDnFields(subjectNode);

  return {
    commonName: subjectFields.CN || 'Digital Signer',
    email: subjectFields.E || '',
    organization: subjectFields.O || '',
    country: subjectFields.C || '',
    issuerName: issuerFields.CN || issuerFields.O || subjectFields.CN || 'Self-Signed Digital ID',
    serialRaw: serialNode.raw,
    serialHex: toHex(serialNode.value),
    issuerDer: issuerNode.raw,
    validFromIso: validityNode?.children[0] ? parseAsn1Time(validityNode.children[0]) : new Date().toISOString(),
    validToIso: validityNode?.children[1] ? parseAsn1Time(validityNode.children[1]) : new Date().toISOString(),
  };
}

function buildDnSequence(fields: { cn: string; email?: string; org?: string; country?: string }): Uint8Array {
  const rdns: Uint8Array[] = [];
  if (fields.country?.trim()) {
    rdns.push(derSet(derSeq(derOid(OID_COUNTRY), derPrintable(fields.country.trim().slice(0, 2).toUpperCase()))));
  }
  if (fields.org?.trim()) {
    rdns.push(derSet(derSeq(derOid(OID_ORG), derUtf8(fields.org.trim()))));
  }
  rdns.push(derSet(derSeq(derOid(OID_CN), derUtf8(fields.cn.trim() || '123PDFWORLD Signer'))));
  if (fields.email?.trim()) {
    rdns.push(derSet(derSeq(derOid(OID_EMAIL), derIa5(fields.email.trim()))));
  }
  return derSeq(...rdns);
}

/**
 * Generates a real RSA-2048 SHA-256 self-signed X.509 v3 Digital ID 100% offline using Web Crypto.
 */
export async function createLocalDigitalIdentity(params: {
  commonName: string;
  email?: string;
  organization?: string;
  country?: string;
}): Promise<StoredDigitalIdentity> {
  const commonName = params.commonName.trim();
  if (!commonName) throw new Error('Enter your full name to generate a Digital ID.');

  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  );

  const spkiDer = new Uint8Array(await crypto.subtle.exportKey('spki', keyPair.publicKey));
  const pkcs8Der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', keyPair.privateKey));

  const serialBytes = new Uint8Array(12);
  crypto.getRandomValues(serialBytes);
  serialBytes[0] = serialBytes[0] & 0x7f;
  if (serialBytes[0] === 0) serialBytes[0] = 0x01;

  const now = new Date();
  const validTo = new Date(now.getTime() + 3 * 365 * 24 * 60 * 60 * 1000);
  const dn = buildDnSequence({
    cn: commonName,
    email: params.email,
    org: params.organization,
    country: params.country,
  });

  const sigAlg = derSeq(derOid(OID_SHA256_WITH_RSA), derNull());

  const extBasicConstraints = derSeq(
    derOid(OID_BASIC_CONSTRAINTS),
    derOctetString(derSeq()),
  );
  const keyUsageBitStr = derTag(0x03, new Uint8Array([0x06, 0xc0]));
  const extKeyUsage = derSeq(
    derOid(OID_KEY_USAGE),
    derTag(0x01, new Uint8Array([0xff])),
    derOctetString(keyUsageBitStr),
  );
  const extensions = derContext(3, derSeq(extBasicConstraints, extKeyUsage), true);

  const tbsCertificate = derSeq(
    derContext(0, derInt(2), true),
    derIntBytes(serialBytes),
    sigAlg,
    dn,
    derSeq(derUtcTime(now), derUtcTime(validTo)),
    dn,
    spkiDer,
    extensions,
  );

  const tbsCopy = new Uint8Array(tbsCertificate.byteLength);
  tbsCopy.set(tbsCertificate);
  const signature = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keyPair.privateKey, tbsCopy.buffer),
  );

  const certDer = derSeq(tbsCertificate, sigAlg, derBitString(signature));
  const fpBytes = await sha256(certDer);

  const identity: StoredDigitalIdentity = {
    id: `cert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    commonName,
    email: (params.email || '').trim(),
    organization: (params.organization || '').trim(),
    country: (params.country || '').trim().toUpperCase(),
    issuerName: `${commonName} (Self-Signed Digital ID)`,
    serialHex: toHex(serialBytes),
    fingerprintSha256: toHex(fpBytes, ':'),
    validFromIso: now.toISOString(),
    validToIso: validTo.toISOString(),
    source: 'self-signed',
    certDerB64: toBase64(certDer),
    privateKeyPkcs8B64: toBase64(pkcs8Der),
    createdAtMs: Date.now(),
  };

  await saveDigitalIdentity(identity);
  return identity;
}

// ============================================================================
// Certificate Import: PEM (.pem / .crt + .key) & PKCS#12 (.p12 / .pfx PBES2)
// ============================================================================

function extractPemBlock(pemText: string, labelPattern: RegExp): Uint8Array | null {
  const re = new RegExp(
    `-----BEGIN (${labelPattern.source})-----([\\s\\S]*?)-----END \\1-----`,
    'i',
  );
  const match = pemText.match(re);
  if (!match) return null;
  return fromBase64(match[2]);
}

async function importRsaPkcs8Key(pkcs8Der: Uint8Array): Promise<CryptoKey> {
  const copy = new Uint8Array(pkcs8Der.byteLength);
  copy.set(pkcs8Der);
  return crypto.subtle.importKey(
    'pkcs8',
    copy.buffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    true,
    ['sign'],
  );
}

async function decryptPbes2(
  algSeq: Asn1Node,
  ciphertext: Uint8Array,
  password: string,
): Promise<Uint8Array> {
  const algOid = decodeOid(algSeq.children[0].value);
  if (algOid !== OID_PBES2) {
    throw new Error(
      'This .p12/.pfx uses legacy RC2/3DES encryption not supported natively in browsers. Re-export with AES-256/PBES2 (OpenSSL 3 / macOS / Windows 11) or upload PEM (.crt + .key) or create a local Digital ID.',
    );
  }
  const pbes2Params = algSeq.children[1];
  const kdfSeq = pbes2Params.children[0];
  const encSeq = pbes2Params.children[1];

  const kdfOid = decodeOid(kdfSeq.children[0].value);
  if (kdfOid !== OID_PBKDF2) {
    throw new Error('Unsupported PKCS#12 key derivation function.');
  }
  const pbkdf2Params = kdfSeq.children[1];
  const salt = pbkdf2Params.children[0].value;
  let iterations = 0;
  for (const b of pbkdf2Params.children[1].value) iterations = (iterations << 8) | b;

  let hashAlg: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-1';
  for (let i = 2; i < pbkdf2Params.children.length; i++) {
    const ch = pbkdf2Params.children[i];
    if (ch.tag === 0x30 && ch.children[0]?.tag === 0x06) {
      const prfOid = decodeOid(ch.children[0].value);
      if (prfOid === OID_HMAC_SHA256) hashAlg = 'SHA-256';
      else if (prfOid === OID_HMAC_SHA384) hashAlg = 'SHA-384';
      else if (prfOid === OID_HMAC_SHA512) hashAlg = 'SHA-512';
      else if (prfOid === OID_HMAC_SHA1) hashAlg = 'SHA-1';
    }
  }

  const encOid = decodeOid(encSeq.children[0].value);
  const keyBits = encOid === OID_AES128_CBC ? 128 : encOid === OID_AES256_CBC ? 256 : 0;
  if (!keyBits) {
    throw new Error(
      'Unsupported PKCS#12 cipher (AES-128-CBC or AES-256-CBC required). You can also import PEM (.crt + .key) or create a local Digital ID.',
    );
  }
  const iv = encSeq.children[1].value;

  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  const saltCopy = new Uint8Array(salt.byteLength);
  saltCopy.set(salt);
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltCopy.buffer, iterations, hash: hashAlg },
    baseKey,
    { name: 'AES-CBC', length: keyBits },
    false,
    ['decrypt'],
  );

  const ivCopy = new Uint8Array(iv.byteLength);
  ivCopy.set(iv);
  const ctCopy = new Uint8Array(ciphertext.byteLength);
  ctCopy.set(ciphertext);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: ivCopy.buffer }, aesKey, ctCopy.buffer);
    return new Uint8Array(plain);
  } catch {
    throw new Error('Incorrect certificate password or corrupted PKCS#12 file.');
  }
}

export async function importPemDigitalIdentity(
  pemCertText: string,
  pemKeyText?: string,
): Promise<StoredDigitalIdentity> {
  const combined = `${pemCertText}\n${pemKeyText || ''}`;
  const certDer = extractPemBlock(combined, /CERTIFICATE/);
  const pkcs8Der = extractPemBlock(combined, /PRIVATE KEY/);
  if (!certDer) {
    throw new Error('No X.509 CERTIFICATE block found in the uploaded PEM/CRT file.');
  }
  if (!pkcs8Der) {
    throw new Error('No PKCS#8 PRIVATE KEY block found. Include both CERTIFICATE and PRIVATE KEY (PKCS#8) in your PEM upload.');
  }

  await importRsaPkcs8Key(pkcs8Der);
  const parsed = parseX509CertificateDer(certDer);
  const fpBytes = await sha256(certDer);

  const identity: StoredDigitalIdentity = {
    id: `cert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    commonName: parsed.commonName,
    email: parsed.email,
    organization: parsed.organization,
    country: parsed.country,
    issuerName: parsed.issuerName,
    serialHex: parsed.serialHex,
    fingerprintSha256: toHex(fpBytes, ':'),
    validFromIso: parsed.validFromIso,
    validToIso: parsed.validToIso,
    source: 'imported-pem',
    certDerB64: toBase64(certDer),
    privateKeyPkcs8B64: toBase64(pkcs8Der),
    createdAtMs: Date.now(),
  };

  await saveDigitalIdentity(identity);
  return identity;
}

export async function importPkcs12DigitalIdentity(
  p12Bytes: Uint8Array,
  password: string,
): Promise<StoredDigitalIdentity> {
  const pfx = parseAsn1(p12Bytes);
  if (pfx.tag !== 0x30 || pfx.children.length < 2) {
    throw new Error('Invalid PKCS#12 (.p12 / .pfx) file.');
  }
  const authSafe = pfx.children[1];
  const contentWrapper = authSafe.children[1];
  if (!contentWrapper) throw new Error('Malformed PKCS#12 authSafe.');
  const authSafeBytes = collectOctetBytes(contentWrapper.children[0] || contentWrapper);
  const authenticatedSafe = parseAsn1(authSafeBytes);

  let foundCertDer: Uint8Array | null = null;
  let foundPkcs8Der: Uint8Array | null = null;

  const inspectSafeContents = async (safeContentsBytes: Uint8Array) => {
    const seq = parseAsn1(safeContentsBytes);
    for (const bag of seq.children) {
      if (bag.tag !== 0x30 || bag.children.length < 2) continue;
      const bagId = decodeOid(bag.children[0].value);
      const bagValWrap = bag.children[1];
      const bagVal = bagValWrap.children[0];
      if (!bagVal) continue;

      if (bagId === OID_PKCS12_KEY_BAG && !foundPkcs8Der) {
        foundPkcs8Der = bagVal.raw;
      } else if (bagId === OID_PKCS12_SHROUDED_KEY_BAG && !foundPkcs8Der) {
        const encAlg = bagVal.children[0];
        const encOctets = collectOctetBytes(bagVal.children[1]);
        foundPkcs8Der = await decryptPbes2(encAlg, encOctets, password);
      } else if (bagId === OID_PKCS12_CERT_BAG && !foundCertDer) {
        const certValWrap = bagVal.children[1];
        const certOctets = certValWrap?.children[0] ? collectOctetBytes(certValWrap.children[0]) : null;
        if (certOctets) foundCertDer = certOctets;
      }
    }
  };

  for (const contentInfo of authenticatedSafe.children) {
    if (contentInfo.tag !== 0x30 || contentInfo.children.length < 2) continue;
    const contentType = decodeOid(contentInfo.children[0].value);
    const contentNode = contentInfo.children[1].children[0];
    if (!contentNode) continue;

    if (contentType === OID_CMS_DATA) {
      await inspectSafeContents(collectOctetBytes(contentNode));
    } else if (contentType === OID_CMS_ENCRYPTED_DATA) {
      const encContentInfo = contentNode.children[1];
      const encAlg = encContentInfo.children[1];
      const encOctetsNode = encContentInfo.children[2];
      const encOctets = collectOctetBytes(encOctetsNode);
      const decrypted = await decryptPbes2(encAlg, encOctets, password);
      await inspectSafeContents(decrypted);
    }
  }

  if (!foundCertDer || !foundPkcs8Der) {
    throw new Error('Could not extract both RSA private key and X.509 certificate from this .p12/.pfx file.');
  }

  await importRsaPkcs8Key(foundPkcs8Der);
  const parsed = parseX509CertificateDer(foundCertDer);
  const fpBytes = await sha256(foundCertDer);

  const identity: StoredDigitalIdentity = {
    id: `cert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    commonName: parsed.commonName,
    email: parsed.email,
    organization: parsed.organization,
    country: parsed.country,
    issuerName: parsed.issuerName,
    serialHex: parsed.serialHex,
    fingerprintSha256: toHex(fpBytes, ':'),
    validFromIso: parsed.validFromIso,
    validToIso: parsed.validToIso,
    source: 'imported-p12',
    certDerB64: toBase64(foundCertDer),
    privateKeyPkcs8B64: toBase64(foundPkcs8Der),
    createdAtMs: Date.now(),
  };

  await saveDigitalIdentity(identity);
  return identity;
}

export function exportIdentityCertPem(identity: StoredDigitalIdentity): string {
  const lines = identity.certDerB64.match(/.{1,64}/g) || [identity.certDerB64];
  return `-----BEGIN CERTIFICATE-----\n${lines.join('\n')}\n-----END CERTIFICATE-----\n`;
}

// ============================================================================
// Offline IndexedDB Storage for User's Personal Digital IDs
// ============================================================================

const CERT_DB_NAME = 'docflow-digital-ids-db';
const CERT_STORE = 'identities';

let certDbPromise: Promise<IDBPDatabase> | null = null;
function getCertDb(): Promise<IDBPDatabase> {
  if (!certDbPromise) {
    certDbPromise = openDB(CERT_DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(CERT_STORE)) {
          db.createObjectStore(CERT_STORE, { keyPath: 'id' });
        }
      },
      terminated() {
        certDbPromise = null;
      },
    }).catch((err) => {
      certDbPromise = null;
      throw err;
    });
  }
  return certDbPromise;
}

export async function listDigitalIdentities(): Promise<StoredDigitalIdentity[]> {
  try {
    const db = await getCertDb();
    const all = (await db.getAll(CERT_STORE)) as StoredDigitalIdentity[];
    return all.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function saveDigitalIdentity(identity: StoredDigitalIdentity): Promise<void> {
  const db = await getCertDb();
  await db.put(CERT_STORE, identity);
}

export async function deleteDigitalIdentity(id: string): Promise<void> {
  const db = await getCertDb();
  await db.delete(CERT_STORE, id);
}

// ============================================================================
// Real RFC 5652 CMS / PKCS#7 Detached PDF Digital Signature Embedding
// ============================================================================

async function buildCmsPkcs7Detached(
  byteRangeHashSha256: Uint8Array,
  certDer: Uint8Array,
  signingDate: Date,
  signAttrsFn: (signedAttrsDer: Uint8Array) => Promise<Uint8Array>,
): Promise<Uint8Array> {
  const parsed = parseX509CertificateDer(certDer);

  const sha256AlgId = derSeq(derOid(OID_SHA256), derNull());
  const rsaAlgId = derSeq(derOid(OID_RSA_ENCRYPTION), derNull());

  const attrContentType = derSeq(
    derOid(OID_ATTR_CONTENT_TYPE),
    derSet(derOid(OID_CMS_DATA)),
  );
  const attrSigningTime = derSeq(
    derOid(OID_ATTR_SIGNING_TIME),
    derSet(derUtcTime(signingDate)),
  );
  const attrMessageDigest = derSeq(
    derOid(OID_ATTR_MESSAGE_DIGEST),
    derSet(derOctetString(byteRangeHashSha256)),
  );

  const signedAttrsForSigning = derSet(attrContentType, attrSigningTime, attrMessageDigest);
  const signatureBytes = await signAttrsFn(signedAttrsForSigning);

  const signedAttrsImplicit = concatU8(
    new Uint8Array([0xa0]),
    signedAttrsForSigning.subarray(1),
  );

  const issuerAndSerialNumber = derSeq(parsed.issuerDer, parsed.serialRaw);

  const signerInfo = derSeq(
    derInt(1),
    issuerAndSerialNumber,
    sha256AlgId,
    signedAttrsImplicit,
    rsaAlgId,
    derOctetString(signatureBytes),
  );

  const signedData = derSeq(
    derInt(1),
    derSet(sha256AlgId),
    derSeq(derOid(OID_CMS_DATA)),
    derContext(0, certDer, true),
    derSet(signerInfo),
  );

  return derSeq(
    derOid(OID_CMS_SIGNED_DATA),
    derContext(0, signedData, true),
  );
}

function formatPdfDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `D:${date.getUTCFullYear()}` +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function findAsciiSubarray(haystack: Uint8Array, needle: string): number {
  const target = new TextEncoder().encode(needle);
  outer: for (let i = 0; i <= haystack.length - target.length; i++) {
    for (let j = 0; j < target.length; j++) {
      if (haystack[i + j] !== target[j]) continue outer;
    }
    return i;
  }
  return -1;
}

function escapePdfText(str: string): string {
  return (str || '')
    .replace(/[^\x20-\x7e]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .trim();
}

function serializePdfValue(obj: unknown, context: PDFDocument['context']): string {
  if (!obj) return 'null';
  if (typeof (obj as { objectNumber?: number; generationNumber?: number }).objectNumber === 'number') {
    const ref = obj as { objectNumber: number; generationNumber: number };
    return `${ref.objectNumber} ${ref.generationNumber} R`;
  }
  if (typeof (obj as { toString?: () => string }).toString === 'function') {
    return (obj as { toString: () => string }).toString();
  }
  void context;
  return 'null';
}

function findLastStartXref(bytes: Uint8Array): { startXrefOffset: number; prevXrefOffset: number } | null {
  const tailLen = Math.min(bytes.length, 4096);
  const tailText = new TextDecoder('latin1').decode(bytes.subarray(bytes.length - tailLen));
  const matches = [...tailText.matchAll(/startxref[\r\n\s]+(\d+)/g)];
  if (matches.length === 0) return null;
  const last = matches[matches.length - 1];
  const prevXrefOffset = parseInt(last[1], 10);
  if (!Number.isFinite(prevXrefOffset) || prevXrefOffset < 0 || prevXrefOffset >= bytes.length) {
    return null;
  }
  return {
    startXrefOffset: bytes.length - tailLen + (last.index ?? 0),
    prevXrefOffset,
  };
}

function detectXrefStreamAtOffset(bytes: Uint8Array, xrefOffset: number): boolean {
  const sliceEnd = Math.min(bytes.length, xrefOffset + 256);
  const head = new TextDecoder('latin1').decode(bytes.subarray(xrefOffset, sliceEnd)).trimStart();
  if (head.startsWith('xref')) return false;
  return /^\d+\s+\d+\s+obj\b/.test(head) && /\/Type\s*\/XRef\b/.test(head);
}

/**
 * Recursively locates an existing /FT /Sig AcroForm field matching `targetName`,
 * traversing both top-level /Fields and nested /Kids trees (as used in MCA V3 / AEM forms).
 */
function findSignatureFieldRecursive(
  context: PDFDocument['context'],
  fieldsArr: PDFArray,
  targetName: string,
  parentPrefix = '',
): { ref: { objectNumber: number; generationNumber: number }; dict: PDFDict } | null {
  for (let i = 0; i < fieldsArr.size(); i++) {
    const rawRef = fieldsArr.get(i);
    const dict = context.lookup(rawRef);
    if (!(dict instanceof PDFDict)) continue;

    const tObj = dict.get(PDFName.of('T'));
    const localName =
      tObj instanceof PDFString || tObj instanceof PDFHexString ? tObj.decodeText() : '';
    const fullName = parentPrefix && localName ? `${parentPrefix}.${localName}` : localName || parentPrefix;

    const ftObj = dict.get(PDFName.of('FT'));
    const isSig = ftObj?.toString() === '/Sig';
    const hasValue = Boolean(dict.get(PDFName.of('V')));

    if (
      isSig &&
      !hasValue &&
      (localName === targetName || fullName === targetName) &&
      typeof (rawRef as { objectNumber?: number }).objectNumber === 'number'
    ) {
      return {
        ref: rawRef as unknown as { objectNumber: number; generationNumber: number },
        dict,
      };
    }

    const kidsArr = dict.lookupMaybe(PDFName.of('Kids'), PDFArray);
    if (kidsArr) {
      const nested = findSignatureFieldRecursive(context, kidsArr, targetName, fullName);
      if (nested) return nested;
    }
  }
  return null;
}

/**
 * Builds a clean vector PDF Form XObject (/Subtype /Form) appearance stream for a digital
 * signature widget so Adobe Acrobat, Chrome, and 123PDFWORLD render the DSC stamp cleanly
 * inside incremental updates without rewriting page content streams.
 */
function buildSignatureAppearanceObject(
  objNum: number,
  fontObjNum: number,
  widthPt: number,
  heightPt: number,
  req: CertificateSigningRequest,
  signDate: Date,
): string {
  const w = Math.max(40, widthPt);
  const h = Math.max(18, heightPt);
  const cn = escapePdfText(req.identity.commonName || 'Digital Signer').slice(0, 44);
  const dateStr = escapePdfText(
    `${signDate.getUTCFullYear()}-${String(signDate.getUTCMonth() + 1).padStart(2, '0')}-${String(signDate.getUTCDate()).padStart(2, '0')} ` +
      `${String(signDate.getUTCHours()).padStart(2, '0')}:${String(signDate.getUTCMinutes()).padStart(2, '0')} UTC`,
  );
  const reason = escapePdfText(req.reason || 'Digitally signed').slice(0, 46);
  const badgeText =
    req.identity.source === 'usb-token' ? 'Digitally signed (USB DSC)' : 'Digitally signed (X.509)';

  const titleSize = Math.max(6.5, Math.min(9.5, h * 0.22));
  const detailSize = Math.max(5.2, Math.min(7.2, h * 0.16));
  const padX = Math.max(4, Math.min(8, w * 0.04));
  const lineGap = Math.max(detailSize + 1.5, (h - 8) / 4);

  const y1 = Math.max(4, h - titleSize - 3);
  const y2 = Math.max(3, y1 - lineGap);
  const y3 = Math.max(3, y2 - lineGap);
  const y4 = Math.max(2, y3 - lineGap);

  const lines: string[] = [
    'q',
    // Crisp white/tinted card background & subtle emerald/slate border
    '0.98 0.995 0.985 rg',
    `0.5 0.5 ${(w - 1).toFixed(2)} ${(h - 1).toFixed(2)} re f`,
    '0.08 0.48 0.34 RG 0.75 w',
    `0.5 0.5 ${(w - 1).toFixed(2)} ${(h - 1).toFixed(2)} re S`,
    // Left verification stripe
    '0.08 0.48 0.34 rg',
    `0.5 0.5 3.0 ${(h - 1).toFixed(2)} re f`,
    // Signer CN
    'BT',
    `/F1 ${titleSize.toFixed(2)} Tf`,
    '0.06 0.09 0.16 rg',
    `${(padX + 2).toFixed(2)} ${y1.toFixed(2)} Td`,
    `(${cn}) Tj`,
    'ET',
    // Badge line
    'BT',
    `/F1 ${detailSize.toFixed(2)} Tf`,
    '0.05 0.42 0.29 rg',
    `${(padX + 2).toFixed(2)} ${y2.toFixed(2)} Td`,
    `(${badgeText}) Tj`,
    'ET',
  ];

  if (h >= 28) {
    lines.push(
      'BT',
      `/F1 ${detailSize.toFixed(2)} Tf`,
      '0.22 0.27 0.35 rg',
      `${(padX + 2).toFixed(2)} ${y3.toFixed(2)} Td`,
      `(Date: ${dateStr}) Tj`,
      'ET',
    );
  }
  if (h >= 38 && reason) {
    lines.push(
      'BT',
      `/F1 ${detailSize.toFixed(2)} Tf`,
      '0.28 0.33 0.42 rg',
      `${(padX + 2).toFixed(2)} ${y4.toFixed(2)} Td`,
      `(Reason: ${reason}) Tj`,
      'ET',
    );
  }
  lines.push('Q');

  const streamContent = lines.join('\n');
  const streamBytes = new TextEncoder().encode(streamContent);

  return (
    `${objNum} 0 obj\n` +
    `<< /Type /XObject /Subtype /Form /BBox [0 0 ${w.toFixed(2)} ${h.toFixed(2)}] ` +
    `/Resources << /Font << /F1 ${fontObjNum} 0 R >> >> /Length ${streamBytes.length} >>\n` +
    `stream\n${streamContent}\nendstream\nendobj\n`
  );
}

function encodeBigEndianUint(val: number, byteLen: number): Uint8Array {
  const out = new Uint8Array(byteLen);
  let v = Math.max(0, Math.floor(val));
  for (let i = byteLen - 1; i >= 0; i--) {
    out[i] = v & 0xff;
    v = Math.floor(v / 256);
  }
  return out;
}

/**
 * Appends a genuine ISO 32000-1 incremental PDF update containing a PKCS#7 detached signature.
 * Original bytes [0 .. pdfBytes.length - 1] are NEVER modified, so:
 *  - All prior digital signatures remain 100% cryptographically valid (multi-DSC sequential signing)
 *  - MCA V3 / government hidden anchor tags (DIN1### / DIN2###), fonts, and permissions stay intact
 *  - Works with both classic xref tables and PDF 1.5+ cross-reference streams (/Type /XRef)
 */
async function appendIncrementalPdfSignature(
  originalBytes: Uint8Array,
  req: CertificateSigningRequest,
  certDer: Uint8Array,
  signDate: Date,
  signAttrsFn: (signedAttrsDer: Uint8Array) => Promise<Uint8Array>,
  externalSignCmsDetachedFn?: (signedBytes: Uint8Array) => Promise<Uint8Array | null>,
): Promise<Uint8Array | null> {
  const xrefMeta = findLastStartXref(originalBytes);
  if (!xrefMeta) return null;

  let pdfDoc: PDFDocument;
  try {
    pdfDoc = await PDFDocument.load(originalBytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    return null;
  }

  const context = pdfDoc.context;
  const pages = pdfDoc.getPages();
  if (pages.length === 0) return null;

  const rootEntry = context.trailerInfo.Root as { objectNumber?: number; generationNumber?: number } | undefined;
  if (!rootEntry || typeof rootEntry.objectNumber !== 'number') return null;

  const infoEntry = context.trailerInfo.Info as { objectNumber?: number; generationNumber?: number } | undefined;
  const encryptEntry = context.trailerInfo.Encrypt as { objectNumber?: number; generationNumber?: number } | undefined;
  const idEntry = context.trailerInfo.ID;

  // Determine highest existing object number so incremental objects never collide
  let maxObjNum = rootEntry.objectNumber;
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (ref.objectNumber > maxObjNum) maxObjNum = ref.objectNumber;
  }
  let nextObjNum = maxObjNum + 1;
  const allocObj = () => nextObjNum++;

  const pageIdx = Math.max(0, Math.min(pages.length - 1, (req.pageNumber || 1) - 1));
  const targetPage = pages[pageIdx];
  const targetPageRef = targetPage.ref;
  const crop = targetPage.getCropBox();

  let widgetRect: [number, number, number, number] = [0, 0, 0, 0];
  if (req.rectNorm && req.rectNorm.width > 0 && req.rectNorm.height > 0) {
    const x1 = crop.x + req.rectNorm.x * crop.width;
    const wPt = req.rectNorm.width * crop.width;
    const hPt = req.rectNorm.height * crop.height;
    const y1 = crop.y + crop.height - (req.rectNorm.y + req.rectNorm.height) * crop.height;
    widgetRect = [x1, y1, x1 + wPt, y1 + hPt];
  }

  const PLACEHOLDER_HEX_LEN = 32768;
  const BYTE_RANGE_PLACEHOLDER = '[0 999999999 999999999 999999999]';
  const sigObjNum = allocObj();

  // For encrypted PDFs (e.g. MCA V3 owner-locked PDFs), omit string fields inside the new
  // incremental objects that would require object-key encryption, keeping /Contents + /ByteRange +
  // /Filter + /SubFilter (which ISO 32000-1 specifies are NEVER encrypted) 100% standards compliant!
  const isOriginalEncrypted = Boolean(encryptEntry);
  const sigOptionalStrings = isOriginalEncrypted
    ? ''
    : ` /Name (${escapePdfText(req.identity.commonName)})` +
      ` /Reason (${escapePdfText(req.reason || 'Digitally signed with 123PDFWORLD Reader')})` +
      ` /Location (${escapePdfText(req.location || 'Local Device')})` +
      ` /M (${formatPdfDate(signDate)})`;

  const sigObjBody =
    `${sigObjNum} 0 obj\n` +
    `<< /Type /Sig /Filter /Adobe.PPKLite /SubFilter /adbe.pkcs7.detached` +
    ` /ByteRange ${BYTE_RANGE_PLACEHOLDER}` +
    ` /Contents <${'0'.repeat(PLACEHOLDER_HEX_LEN)}>` +
    `${sigOptionalStrings} >>\nendobj\n`;

  const updatedObjects: Array<{ objNum: number; genNum: number; content: string }> = [
    { objNum: sigObjNum, genNum: 0, content: sigObjBody },
  ];

  // Optional clean vector /AP appearance stream when signing unencrypted PDFs with a visible rect
  let apObjNum: number | null = null;
  const hasVisibleRect = widgetRect[2] - widgetRect[0] >= 12 && widgetRect[3] - widgetRect[1] >= 10;
  if (hasVisibleRect && !isOriginalEncrypted) {
    const fontObjNum = allocObj();
    apObjNum = allocObj();
    updatedObjects.push({
      objNum: fontObjNum,
      genNum: 0,
      content: `${fontObjNum} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
    });
    updatedObjects.push({
      objNum: apObjNum,
      genNum: 0,
      content: buildSignatureAppearanceObject(
        apObjNum,
        fontObjNum,
        widgetRect[2] - widgetRect[0],
        widgetRect[3] - widgetRect[1],
        req,
        signDate,
      ),
    });
  }

  const existingAcroEntry = pdfDoc.catalog.get(PDFName.of('AcroForm'));
  const existingAcroDict = pdfDoc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);

  // Try to bind to an existing unsigned /FT /Sig widget (including nested /Kids)
  let boundExisting = false;
  if (req.targetFieldName && existingAcroDict) {
    const fieldsArr = existingAcroDict.lookupMaybe(PDFName.of('Fields'), PDFArray);
    if (fieldsArr) {
      const match = findSignatureFieldRecursive(context, fieldsArr, req.targetFieldName);
      if (match) {
        const clonedEntries: string[] = [];
        for (const [k, v] of match.dict.entries()) {
          const keyName = k.toString();
          if (keyName === '/V' || keyName === '/F' || keyName === '/AP') continue;
          clonedEntries.push(`${keyName} ${serializePdfValue(v, context)}`);
        }
        clonedEntries.push(`/V ${sigObjNum} 0 R`);
        clonedEntries.push('/F 132');
        if (apObjNum !== null) {
          clonedEntries.push(`/AP << /N ${apObjNum} 0 R >>`);
        }
        updatedObjects.push({
          objNum: match.ref.objectNumber,
          genNum: match.ref.generationNumber || 0,
          content: `${match.ref.objectNumber} ${match.ref.generationNumber || 0} obj\n<< ${clonedEntries.join(' ')} >>\nendobj\n`,
        });

        // Ensure AcroForm has /SigFlags 3
        if (
          existingAcroEntry &&
          typeof (existingAcroEntry as { objectNumber?: number }).objectNumber === 'number'
        ) {
          const acroRef = existingAcroEntry as unknown as { objectNumber: number; generationNumber: number };
          const acroEntries: string[] = [];
          for (const [k, v] of existingAcroDict.entries()) {
            if (k.toString() === '/SigFlags') continue;
            acroEntries.push(`${k.toString()} ${serializePdfValue(v, context)}`);
          }
          acroEntries.push('/SigFlags 3');
          updatedObjects.push({
            objNum: acroRef.objectNumber,
            genNum: acroRef.generationNumber || 0,
            content: `${acroRef.objectNumber} ${acroRef.generationNumber || 0} obj\n<< ${acroEntries.join(' ')} >>\nendobj\n`,
          });
        } else {
          // Direct AcroForm dict in Catalog -> update Catalog incrementally
          const catEntries: string[] = [];
          for (const [k, v] of pdfDoc.catalog.entries()) {
            if (k.toString() === '/AcroForm') continue;
            catEntries.push(`${k.toString()} ${serializePdfValue(v, context)}`);
          }
          const acroEntries: string[] = [];
          for (const [k, v] of existingAcroDict.entries()) {
            if (k.toString() === '/SigFlags') continue;
            acroEntries.push(`${k.toString()} ${serializePdfValue(v, context)}`);
          }
          acroEntries.push('/SigFlags 3');
          catEntries.push(`/AcroForm << ${acroEntries.join(' ')} >>`);
          updatedObjects.push({
            objNum: rootEntry.objectNumber,
            genNum: rootEntry.generationNumber || 0,
            content: `${rootEntry.objectNumber} ${rootEntry.generationNumber || 0} obj\n<< ${catEntries.join(' ')} >>\nendobj\n`,
          });
        }
        boundExisting = true;
      }
    }
  }

  if (!boundExisting) {
    const widgetObjNum = allocObj();
    const cleanFieldName = escapePdfText(
      (req.targetFieldName || '').trim() || `DocFlowSignature_${Date.now()}`,
    );
    const tPart = isOriginalEncrypted ? '' : ` /T (${cleanFieldName})`;
    const apPart = apObjNum !== null ? ` /AP << /N ${apObjNum} 0 R >>` : '';
    const widgetBody =
      `${widgetObjNum} 0 obj\n` +
      `<< /Type /Annot /Subtype /Widget /FT /Sig${tPart}` +
      ` /Rect [${widgetRect.map((n) => n.toFixed(2)).join(' ')}]` +
      ` /V ${sigObjNum} 0 R /F 132 /P ${targetPageRef.objectNumber} ${targetPageRef.generationNumber || 0} R${apPart} >>\nendobj\n`;
    updatedObjects.push({ objNum: widgetObjNum, genNum: 0, content: widgetBody });

    // Update target Page dictionary incrementally to add widgetObjNum to /Annots
    const existingAnnotsArr = targetPage.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    const annotRefs: string[] = [];
    if (existingAnnotsArr) {
      for (let i = 0; i < existingAnnotsArr.size(); i++) {
        annotRefs.push(serializePdfValue(existingAnnotsArr.get(i), context));
      }
    }
    annotRefs.push(`${widgetObjNum} 0 R`);

    const pageEntries: string[] = [];
    for (const [k, v] of targetPage.node.entries()) {
      if (k.toString() === '/Annots') continue;
      pageEntries.push(`${k.toString()} ${serializePdfValue(v, context)}`);
    }
    pageEntries.push(`/Annots [${annotRefs.join(' ')}]`);
    updatedObjects.push({
      objNum: targetPageRef.objectNumber,
      genNum: targetPageRef.generationNumber || 0,
      content: `${targetPageRef.objectNumber} ${targetPageRef.generationNumber || 0} obj\n<< ${pageEntries.join(' ')} >>\nendobj\n`,
    });

    // Update AcroForm (indirect or direct in Catalog)
    if (existingAcroDict) {
      const existingFieldsArr = existingAcroDict.lookupMaybe(PDFName.of('Fields'), PDFArray);
      const fieldRefs: string[] = [];
      if (existingFieldsArr) {
        for (let i = 0; i < existingFieldsArr.size(); i++) {
          fieldRefs.push(serializePdfValue(existingFieldsArr.get(i), context));
        }
      }
      fieldRefs.push(`${widgetObjNum} 0 R`);

      const acroEntries: string[] = [];
      for (const [k, v] of existingAcroDict.entries()) {
        const kn = k.toString();
        if (kn === '/Fields' || kn === '/SigFlags') continue;
        acroEntries.push(`${kn} ${serializePdfValue(v, context)}`);
      }
      acroEntries.push(`/Fields [${fieldRefs.join(' ')}]`);
      acroEntries.push('/SigFlags 3');

      if (
        existingAcroEntry &&
        typeof (existingAcroEntry as { objectNumber?: number }).objectNumber === 'number'
      ) {
        const acroRef = existingAcroEntry as unknown as { objectNumber: number; generationNumber: number };
        updatedObjects.push({
          objNum: acroRef.objectNumber,
          genNum: acroRef.generationNumber || 0,
          content: `${acroRef.objectNumber} ${acroRef.generationNumber || 0} obj\n<< ${acroEntries.join(' ')} >>\nendobj\n`,
        });
      } else {
        const catEntries: string[] = [];
        for (const [k, v] of pdfDoc.catalog.entries()) {
          if (k.toString() === '/AcroForm') continue;
          catEntries.push(`${k.toString()} ${serializePdfValue(v, context)}`);
        }
        catEntries.push(`/AcroForm << ${acroEntries.join(' ')} >>`);
        updatedObjects.push({
          objNum: rootEntry.objectNumber,
          genNum: rootEntry.generationNumber || 0,
          content: `${rootEntry.objectNumber} ${rootEntry.generationNumber || 0} obj\n<< ${catEntries.join(' ')} >>\nendobj\n`,
        });
      }
    } else {
      const acroObjNum = allocObj();
      updatedObjects.push({
        objNum: acroObjNum,
        genNum: 0,
        content: `${acroObjNum} 0 obj\n<< /Fields [${widgetObjNum} 0 R] /SigFlags 3 >>\nendobj\n`,
      });
      const catEntries: string[] = [];
      for (const [k, v] of pdfDoc.catalog.entries()) {
        if (k.toString() === '/AcroForm') continue;
        catEntries.push(`${k.toString()} ${serializePdfValue(v, context)}`);
      }
      catEntries.push(`/AcroForm ${acroObjNum} 0 R`);
      updatedObjects.push({
        objNum: rootEntry.objectNumber,
        genNum: rootEntry.generationNumber || 0,
        content: `${rootEntry.objectNumber} ${rootEntry.generationNumber || 0} obj\n<< ${catEntries.join(' ')} >>\nendobj\n`,
      });
    }
  }

  // Deduplicate by object number (keep last definition if same obj updated twice)
  const dedupMap = new Map<number, { objNum: number; genNum: number; content: string }>();
  for (const item of updatedObjects) {
    dedupMap.set(item.objNum, item);
  }
  const finalObjects = Array.from(dedupMap.values()).sort((a, b) => a.objNum - b.objNum);

  const enc = new TextEncoder();
  const needsLeadingNewline =
    originalBytes.length > 0 &&
    originalBytes[originalBytes.length - 1] !== 0x0a &&
    originalBytes[originalBytes.length - 1] !== 0x0d;

  const chunks: Uint8Array[] = [originalBytes];
  let cursor = originalBytes.length;
  if (needsLeadingNewline) {
    const nl = enc.encode('\n');
    chunks.push(nl);
    cursor += nl.length;
  }

  const objOffsets = new Map<number, { offset: number; genNum: number }>();
  for (const item of finalObjects) {
    objOffsets.set(item.objNum, { offset: cursor, genNum: item.genNum });
    const bytes = enc.encode(item.content);
    chunks.push(bytes);
    cursor += bytes.length;
  }

  const useXrefStream = detectXrefStreamAtOffset(originalBytes, xrefMeta.prevXrefOffset);
  const rootStr = `${rootEntry.objectNumber} ${rootEntry.generationNumber || 0} R`;
  const infoStr =
    infoEntry && typeof infoEntry.objectNumber === 'number'
      ? ` /Info ${infoEntry.objectNumber} ${infoEntry.generationNumber || 0} R`
      : '';
  const encryptStr =
    encryptEntry && typeof encryptEntry.objectNumber === 'number'
      ? ` /Encrypt ${encryptEntry.objectNumber} ${encryptEntry.generationNumber || 0} R`
      : '';
  const idStr = idEntry ? ` /ID ${serializePdfValue(idEntry, context)}` : '';

  const newXrefOffset = cursor;

  if (useXrefStream) {
    const xrefObjNum = allocObj();
    objOffsets.set(xrefObjNum, { offset: newXrefOffset, genNum: 0 });
    const finalSize = Math.max(nextObjNum, xrefObjNum + 1);
    const sortedNums = Array.from(objOffsets.keys()).sort((a, b) => a - b);

    // Group consecutive object numbers into /Index [start count ...] pairs
    const indexPairs: number[] = [];
    const entryRows: Uint8Array[] = [];
    let i = 0;
    while (i < sortedNums.length) {
      const start = sortedNums[i];
      let count = 1;
      while (i + count < sortedNums.length && sortedNums[i + count] === start + count) {
        count++;
      }
      indexPairs.push(start, count);
      for (let k = 0; k < count; k++) {
        const num = sortedNums[i + k];
        const meta = objOffsets.get(num)!;
        // W = [1 4 2] -> type=1 (in-use uncompressed), 4-byte offset, 2-byte gen
        entryRows.push(
          concatU8(
            new Uint8Array([1]),
            encodeBigEndianUint(meta.offset, 4),
            encodeBigEndianUint(meta.genNum, 2),
          ),
        );
      }
      i += count;
    }

    const streamData = concatU8(...entryRows);
    const xrefHeader =
      `${xrefObjNum} 0 obj\n` +
      `<< /Type /XRef /Size ${finalSize} /W [1 4 2] /Index [${indexPairs.join(' ')}]` +
      ` /Root ${rootStr}${infoStr}${encryptStr}${idStr}` +
      ` /Prev ${xrefMeta.prevXrefOffset} /Length ${streamData.length} >>\nstream\n`;
    const xrefFooter = `\nendstream\nendobj\nstartxref\n${newXrefOffset}\n%%EOF\n`;
    chunks.push(enc.encode(xrefHeader), streamData, enc.encode(xrefFooter));
  } else {
    const finalSize = nextObjNum;
    const sortedNums = Array.from(objOffsets.keys()).sort((a, b) => a - b);
    const xrefLines: string[] = ['xref'];
    let i = 0;
    while (i < sortedNums.length) {
      const start = sortedNums[i];
      let count = 1;
      while (i + count < sortedNums.length && sortedNums[i + count] === start + count) {
        count++;
      }
      xrefLines.push(`${start} ${count}`);
      for (let k = 0; k < count; k++) {
        const meta = objOffsets.get(sortedNums[i + k])!;
        const offStr = String(meta.offset).padStart(10, '0');
        const genStr = String(meta.genNum).padStart(5, '0');
        xrefLines.push(`${offStr} ${genStr} n `);
      }
      i += count;
    }
    const trailerBlock =
      `${xrefLines.join('\n')}\n` +
      `trailer\n<< /Size ${finalSize} /Root ${rootStr}${infoStr}${encryptStr}${idStr}` +
      ` /Prev ${xrefMeta.prevXrefOffset} >>\n` +
      `startxref\n${newXrefOffset}\n%%EOF\n`;
    chunks.push(enc.encode(trailerBlock));
  }

  const signedPdf = concatU8(...chunks);

  // Locate the newly appended ByteRange & Contents placeholders strictly inside the appended tail
  const appendStart = originalBytes.length;
  const tailSlice = signedPdf.subarray(appendStart);
  const localBrPos = findAsciiSubarray(tailSlice, BYTE_RANGE_PLACEHOLDER);
  if (localBrPos < 0) return null;
  const brPos = appendStart + localBrPos;
  const brLen = BYTE_RANGE_PLACEHOLDER.length;

  const contentsNeedle = `<${'0'.repeat(64)}`;
  const localContentsPos = findAsciiSubarray(tailSlice.subarray(localBrPos), contentsNeedle);
  if (localContentsPos < 0) return null;
  const contentsLtPos = brPos + localContentsPos;
  const contentsGtPos = contentsLtPos + 1 + PLACEHOLDER_HEX_LEN;
  if (signedPdf[contentsGtPos] !== 0x3e) return null;

  const r1Start = 0;
  const r1Len = contentsLtPos;
  const r2Start = contentsGtPos + 1;
  const r2Len = signedPdf.length - r2Start;
  const actualBr = `[${r1Start} ${r1Len} ${r2Start} ${r2Len}]`;
  if (actualBr.length > brLen) {
    throw new Error('PDF file too large for signature ByteRange placeholder.');
  }
  signedPdf.set(enc.encode(actualBr.padEnd(brLen, ' ')), brPos);

  const signedBytes = concatU8(
    signedPdf.subarray(r1Start, r1Start + r1Len),
    signedPdf.subarray(r2Start, r2Start + r2Len),
  );

  let cmsDer: Uint8Array | null = null;
  if (externalSignCmsDetachedFn) {
    cmsDer = await externalSignCmsDetachedFn(signedBytes);
  }
  if (!cmsDer || cmsDer.length === 0) {
    const byteRangeDigest = await sha256(signedBytes);
    cmsDer = await buildCmsPkcs7Detached(byteRangeDigest, certDer, signDate, signAttrsFn);
  }

  const cmsHex = toHex(cmsDer);
  if (cmsHex.length > PLACEHOLDER_HEX_LEN) {
    throw new Error('Digital certificate signature exceeds PDF placeholder capacity.');
  }
  signedPdf.set(enc.encode(cmsHex.padEnd(PLACEHOLDER_HEX_LEN, '0')), contentsLtPos + 1);
  return signedPdf;
}

/**
 * Embeds a real ISO 32000-1 §12.8 PKCS#7 detached digital signature (/Type /Sig, /ByteRange, /Contents)
 * into a PDF using either a local X.509 RSA private key OR a hardware USB DSC token external signer.
 *
 * Defaults to TRUE INCREMENTAL PDF UPDATES so:
 *  - Multiple sequential USB DSC signatures (e.g. MCA V3 DIR-12 Director + CA) all remain valid
 *  - Original MCA V3 hidden anchors (DIN1### / DIN2###), encryption, and structure are preserved byte-for-byte
 */
export async function signPdfWithCertificate(
  pdfBytes: Uint8Array,
  req: CertificateSigningRequest,
  externalSignAttrsFn?: (signedAttrsDer: Uint8Array) => Promise<Uint8Array>,
  externalSignCmsDetachedFn?: (signedBytes: Uint8Array) => Promise<Uint8Array | null>,
  pdfPassword?: string,
): Promise<Uint8Array> {
  const certDer = fromBase64(req.identity.certDerB64);
  const signDate = req.signedAtIso ? new Date(req.signedAtIso) : new Date();

  const signAttrsFn =
    externalSignAttrsFn ||
    (async (signedAttrsDer: Uint8Array) => {
      const pkcs8Der = fromBase64(req.identity.privateKeyPkcs8B64);
      const privateKey = await importRsaPkcs8Key(pkcs8Der);
      const copy = new Uint8Array(signedAttrsDer.byteLength);
      copy.set(signedAttrsDer);
      return new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, copy.buffer));
    });

  // 1. Primary path: True ISO 32000-1 incremental PDF update (preserves prior DSCs & MCA V3 structure)
  try {
    const incrementalSigned = await appendIncrementalPdfSignature(
      pdfBytes,
      req,
      certDer,
      signDate,
      signAttrsFn,
      externalSignCmsDetachedFn,
    );
    if (incrementalSigned && incrementalSigned.length > pdfBytes.length) {
      return incrementalSigned;
    }
  } catch (err) {
    // Re-throw real cryptographic / USB token PIN errors instead of silently falling back
    const msg = err instanceof Error ? err.message : String(err);
    if (/pin|token|usb|certificate|placeholder|canceled|cancelled/i.test(msg)) {
      throw err;
    }
  }

  // 2. Fallback path for severely damaged / malformed PDFs without a valid startxref
  const pdfDoc = await loadReadablePdfDocument(pdfBytes, pdfPassword || '');
  const context = pdfDoc.context;
  const pages = pdfDoc.getPages();
  if (pages.length === 0) {
    throw new Error('Cannot digitally sign a PDF with zero pages.');
  }
  const pageIdx = Math.max(0, Math.min(pages.length - 1, (req.pageNumber || 1) - 1));
  const targetPage = pages[pageIdx];

  const PLACEHOLDER_HEX_LEN = 32768;
  const BYTE_RANGE_PLACEHOLDER_VAL = 999999999;

  const byteRangeArray = PDFArray.withContext(context);
  byteRangeArray.push(PDFNumber.of(0));
  byteRangeArray.push(PDFNumber.of(BYTE_RANGE_PLACEHOLDER_VAL));
  byteRangeArray.push(PDFNumber.of(BYTE_RANGE_PLACEHOLDER_VAL));
  byteRangeArray.push(PDFNumber.of(BYTE_RANGE_PLACEHOLDER_VAL));

  const sigDict = context.obj({
    Type: PDFName.of('Sig'),
    Filter: PDFName.of('Adobe.PPKLite'),
    SubFilter: PDFName.of('adbe.pkcs7.detached'),
    ByteRange: byteRangeArray,
    Contents: PDFHexString.of('0'.repeat(PLACEHOLDER_HEX_LEN)),
    Name: PDFString.of(req.identity.commonName),
    Reason: PDFString.of(req.reason || 'Digitally signed with 123PDFWORLD Reader'),
    Location: PDFString.of(req.location || 'Local Device'),
    M: PDFString.of(formatPdfDate(signDate)),
  });
  const sigDictRef = context.register(sigDict);

  const sigFieldName = (req.targetFieldName || '').trim() || `DocFlowSignature_${Date.now()}`;
  const crop = targetPage.getCropBox();
  let widgetRect: [number, number, number, number] = [0, 0, 0, 0];
  if (req.rectNorm && req.rectNorm.width > 0 && req.rectNorm.height > 0) {
    const x1 = crop.x + req.rectNorm.x * crop.width;
    const wPt = req.rectNorm.width * crop.width;
    const hPt = req.rectNorm.height * crop.height;
    const y1 = crop.y + crop.height - (req.rectNorm.y + req.rectNorm.height) * crop.height;
    widgetRect = [x1, y1, x1 + wPt, y1 + hPt];
  }

  let boundExistingWidget = false;
  const existingAcro = pdfDoc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  if (req.targetFieldName && existingAcro) {
    const fieldsArr = existingAcro.lookupMaybe(PDFName.of('Fields'), PDFArray);
    if (fieldsArr) {
      const match = findSignatureFieldRecursive(context, fieldsArr, req.targetFieldName);
      if (match) {
        match.dict.set(PDFName.of('V'), sigDictRef);
        match.dict.set(PDFName.of('F'), PDFNumber.of(132));
        if (widgetRect[2] > widgetRect[0] && widgetRect[3] > widgetRect[1]) {
          match.dict.set(PDFName.of('Rect'), context.obj(widgetRect));
        }
        existingAcro.set(PDFName.of('SigFlags'), PDFNumber.of(3));
        boundExistingWidget = true;
      }
    }
  }

  if (!boundExistingWidget) {
    const widgetDict = context.obj({
      Type: PDFName.of('Annot'),
      Subtype: PDFName.of('Widget'),
      FT: PDFName.of('Sig'),
      T: PDFString.of(sigFieldName),
      Rect: widgetRect,
      V: sigDictRef,
      F: PDFNumber.of(132),
      P: targetPage.ref,
    });
    const widgetRef = context.register(widgetDict);

    const existingAnnots = targetPage.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (existingAnnots) {
      existingAnnots.push(widgetRef);
    } else {
      const annotsArr = PDFArray.withContext(context);
      annotsArr.push(widgetRef);
      targetPage.node.set(PDFName.of('Annots'), annotsArr);
    }

    if (!existingAcro) {
      const fieldsArr = PDFArray.withContext(context);
      fieldsArr.push(widgetRef);
      const newAcro = context.obj({
        Fields: fieldsArr,
        SigFlags: PDFNumber.of(3),
      });
      pdfDoc.catalog.set(PDFName.of('AcroForm'), context.register(newAcro));
    } else {
      const fieldsArr = existingAcro.lookupMaybe(PDFName.of('Fields'), PDFArray);
      if (fieldsArr) {
        fieldsArr.push(widgetRef);
      } else {
        const fresh = PDFArray.withContext(context);
        fresh.push(widgetRef);
        existingAcro.set(PDFName.of('Fields'), fresh);
      }
      existingAcro.set(PDFName.of('SigFlags'), PDFNumber.of(3));
    }
  }

  const rawPdf = await pdfDoc.save({ useObjectStreams: false });
  const signedPdf = new Uint8Array(rawPdf);

  const brNeedle = `[ 0 ${BYTE_RANGE_PLACEHOLDER_VAL} ${BYTE_RANGE_PLACEHOLDER_VAL} ${BYTE_RANGE_PLACEHOLDER_VAL} ]`;
  const brAltNeedle = `[0 ${BYTE_RANGE_PLACEHOLDER_VAL} ${BYTE_RANGE_PLACEHOLDER_VAL} ${BYTE_RANGE_PLACEHOLDER_VAL}]`;
  let brPos = findAsciiSubarray(signedPdf, brNeedle);
  let brLen = brNeedle.length;
  if (brPos < 0) {
    brPos = findAsciiSubarray(signedPdf, brAltNeedle);
    brLen = brAltNeedle.length;
  }
  if (brPos < 0) {
    const latinText = new TextDecoder('latin1').decode(signedPdf);
    const rx = /\[\s*0\s+999999999\s+999999999\s+999999999\s*\]/;
    const m = rx.exec(latinText);
    if (m && typeof m.index === 'number') {
      brPos = m.index;
      brLen = m[0].length;
    }
  }
  if (brPos < 0) {
    throw new Error('Could not locate PDF signature ByteRange placeholder.');
  }

  const contentsStartNeedle = `<${'0'.repeat(64)}`;
  const searchWindowStart = Math.max(0, brPos - 2048);
  const searchWindowEnd = Math.min(signedPdf.length, brPos + 4096 + PLACEHOLDER_HEX_LEN);
  const localPos = findAsciiSubarray(
    signedPdf.subarray(searchWindowStart, searchWindowEnd),
    contentsStartNeedle,
  );
  const contentsLtPos =
    localPos >= 0
      ? searchWindowStart + localPos
      : findAsciiSubarray(signedPdf, contentsStartNeedle);
  if (contentsLtPos < 0) {
    throw new Error('Could not locate PDF signature Contents placeholder.');
  }
  const contentsGtPos = contentsLtPos + 1 + PLACEHOLDER_HEX_LEN;
  if (signedPdf[contentsGtPos] !== 0x3e) {
    throw new Error('Unexpected PDF signature Contents boundary.');
  }

  const r1Start = 0;
  const r1Len = contentsLtPos;
  const r2Start = contentsGtPos + 1;
  const r2Len = signedPdf.length - r2Start;
  const actualBr = `[${r1Start} ${r1Len} ${r2Start} ${r2Len}]`;
  if (actualBr.length > brLen) {
    throw new Error('PDF file too large for signature ByteRange placeholder.');
  }
  const paddedBr = actualBr.padEnd(brLen, ' ');
  signedPdf.set(new TextEncoder().encode(paddedBr), brPos);

  const signedBytes = concatU8(
    signedPdf.subarray(r1Start, r1Start + r1Len),
    signedPdf.subarray(r2Start, r2Start + r2Len),
  );

  let cmsDer: Uint8Array | null = null;
  if (externalSignCmsDetachedFn) {
    cmsDer = await externalSignCmsDetachedFn(signedBytes);
  }
  if (!cmsDer || cmsDer.length === 0) {
    const byteRangeDigest = await sha256(signedBytes);
    cmsDer = await buildCmsPkcs7Detached(byteRangeDigest, certDer, signDate, signAttrsFn);
  }

  const cmsHex = toHex(cmsDer);
  if (cmsHex.length > PLACEHOLDER_HEX_LEN) {
    throw new Error('Digital certificate signature exceeds PDF placeholder capacity.');
  }
  const paddedHex = cmsHex.padEnd(PLACEHOLDER_HEX_LEN, '0');
  signedPdf.set(new TextEncoder().encode(paddedHex), contentsLtPos + 1);

  return signedPdf;
}

// ============================================================================
// Adobe-Style Visual Certificate Signature Stamp Renderer
// ============================================================================

export function renderCertificateStampDataUrl(req: CertificateSigningRequest): string {
  const w = 680;
  const h = 196;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#1E40AF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.roundRect(4, 4, 14, h - 8, [16, 0, 0, 16]);
  ctx.fill();

  ctx.save();
  ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
  ctx.beginPath();
  ctx.arc(140, h / 2, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ECFDF5';
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(30, 18, 174, 28, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#047857';
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    req.identity.source === 'usb-token' ? '✓ USB TOKEN DSC' : '✓ DIGITALLY SIGNED',
    44,
    37,
  );

  const displayName = req.identity.commonName || 'Digital Signer';
  ctx.fillStyle = '#0F172A';
  let nameFontSize = 36;
  ctx.font = `italic 600 ${nameFontSize}px "Brush Script MT", "Segoe Script", Georgia, serif`;
  while (ctx.measureText(displayName).width > 245 && nameFontSize > 18) {
    nameFontSize -= 2;
    ctx.font = `italic 600 ${nameFontSize}px "Brush Script MT", "Segoe Script", Georgia, serif`;
  }
  ctx.fillText(displayName, 32, 118);

  ctx.fillStyle = '#475569';
  ctx.font = '600 12px ui-monospace, SFMono-Regular, monospace';
  const shortFp = req.identity.fingerprintSha256.replace(/:/g, '').slice(0, 16);
  ctx.fillText(`CERT SHA256: ${shortFp}…`, 32, 166);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(298, 22);
  ctx.lineTo(298, h - 22);
  ctx.stroke();

  const dateObj = req.signedAtIso ? new Date(req.signedAtIso) : new Date();
  const dateStr = dateObj.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const rightX = 316;
  const maxRightW = w - rightX - 20;
  const drawTruncated = (text: string, y: number, bold = false, color = '#1E293B', size = 14) => {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '500'} ${size}px system-ui, -apple-system, sans-serif`;
    let out = text;
    while (ctx.measureText(out).width > maxRightW && out.length > 6) {
      out = out.slice(0, -2) + '…';
    }
    ctx.fillText(out, rightX, y);
  };

  drawTruncated(`Digitally signed by ${displayName}`, 42, true, '#0F172A', 15);
  const dnParts = [
    req.identity.organization ? `O=${req.identity.organization}` : '',
    req.identity.email ? `E=${req.identity.email}` : '',
    req.identity.country ? `C=${req.identity.country}` : '',
  ].filter(Boolean);
  drawTruncated(
    dnParts.length > 0 ? `DN: ${dnParts.join(', ')}` : `Issuer: ${req.identity.issuerName}`,
    68,
    false,
    '#334155',
    13,
  );
  drawTruncated(`Reason: ${req.reason || 'Document Approval'}`, 96, false, '#334155', 13);
  drawTruncated(`Location: ${req.location || 'Local System'}`, 122, false, '#334155', 13);
  drawTruncated(`Date: ${dateStr}`, 148, false, '#334155', 13);
  drawTruncated(
    req.identity.source === 'usb-token'
      ? `USB Token (${req.usbTokenMeta?.tokenLabel || 'Hardware DSC'}) · PKCS#7`
      : 'PKCS#7 / X.509 Cryptographic Seal',
    173,
    true,
    '#1D4ED8',
    12,
  );

  const dataUrl = canvas.toDataURL('image/png');
  canvas.width = 0;
  canvas.height = 0;
  return dataUrl;
}

// ============================================================================
// PDF Digital Signature Inspector
// ============================================================================

function unescapePdfLiteral(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .trim();
}

function formatReadablePdfDate(raw: string): string {
  const m = raw.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?/);
  if (!m) return raw || 'Unknown date';
  const d = new Date(
    Date.UTC(
      parseInt(m[1], 10),
      parseInt(m[2], 10) - 1,
      parseInt(m[3], 10),
      parseInt(m[4] || '0', 10),
      parseInt(m[5] || '0', 10),
      parseInt(m[6] || '0', 10),
    ),
  );
  return isNaN(d.getTime()) ? raw : d.toLocaleString();
}

/**
 * Inspects raw PDF bytes for embedded ISO 32000-1 digital signatures (/Type /Sig, /ByteRange).
 */
export function inspectPdfSignatures(pdfBytes: Uint8Array): DetectedPdfSignature[] {
  if (!pdfBytes || pdfBytes.length < 64) return [];
  const text = new TextDecoder('latin1').decode(pdfBytes);
  const signatures: DetectedPdfSignature[] = [];
  const subFilterRegex = /\/SubFilter\s*\/(adbe\.pkcs7\.(?:detached|sha1)|ETSI\.CAdES\.detached)/g;

  let match: RegExpExecArray | null;
  while ((match = subFilterRegex.exec(text)) !== null) {
    const subFilter = match[1] || 'adbe.pkcs7.detached';
    const startIdx = text.lastIndexOf('<<', match.index);
    const endIdx = text.indexOf('>>', match.index);
    if (startIdx < 0 || endIdx < 0 || endIdx - startIdx > 65536) continue;
    const block = text.slice(startIdx, endIdx + 2);

    const nameMatch = block.match(/\/Name\s*\(([^)]*)\)/);
    const reasonMatch = block.match(/\/Reason\s*\(([^)]*)\)/);
    const locMatch = block.match(/\/Location\s*\(([^)]*)\)/);
    const dateMatch = block.match(/\/M\s*\(([^)]*)\)/);
    const brMatch = block.match(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/);

    let byteRangeValid = false;
    if (brMatch) {
      const a = parseInt(brMatch[1], 10);
      const b = parseInt(brMatch[2], 10);
      const c = parseInt(brMatch[3], 10);
      const d = parseInt(brMatch[4], 10);
      byteRangeValid = a === 0 && b > 0 && c > b && c + d <= pdfBytes.length;
    }

    signatures.push({
      signerName: nameMatch ? unescapePdfLiteral(nameMatch[1]) : 'Certificate Signer',
      reason: reasonMatch ? unescapePdfLiteral(reasonMatch[1]) : 'Digitally signed',
      location: locMatch ? unescapePdfLiteral(locMatch[1]) : '',
      signedDate: dateMatch ? formatReadablePdfDate(unescapePdfLiteral(dateMatch[1])) : '',
      subFilter,
      byteRangeValid,
    });
  }
  return signatures;
}
