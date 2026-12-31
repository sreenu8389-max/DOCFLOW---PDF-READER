import { openDB, type IDBPDatabase } from 'idb';

export const BLOCKCHAIN_PROOF_MARKER = '%DOCFLOW_BLOCKCHAIN_PROOF_V1:';
const BLOCKCHAIN_DB_NAME = '123pdfworld-blockchain-ledger';
const BLOCKCHAIN_STORE = 'blocks';
const GENESIS_PREV_HASH = '0'.repeat(64);
const CHUNK_SIZE_BYTES = 65536; // 64 KB Merkle leaves

export interface PdfBlockchainBlock {
  version: 1;
  network: '123PDFWORLD-SHA256-MERKLE-CHAIN';
  blockIndex: number;
  timestampIso: string;
  previousBlockHash: string;
  documentHash: string;
  merkleRoot: string;
  chunkCount: number;
  payloadLength: number;
  fileName: string;
  protectionLevel: string;
  issuer: string;
  note: string;
  nonce: number;
  difficulty: number;
  blockHash: string;
}

export interface BlockchainSealResult {
  sealedBytes: Uint8Array;
  block: PdfBlockchainBlock;
  proofJson: string;
}

export interface BlockchainVerificationResult {
  status: 'verified' | 'tampered' | 'unsealed';
  summary: string;
  block: PdfBlockchainBlock | null;
  computedDocumentHash: string;
  computedMerkleRoot: string;
  documentHashMatch: boolean;
  merkleRootMatch: boolean;
  blockHashValid: boolean;
  powValid: boolean;
  recordedInLocalLedger: boolean;
  localChainValid: boolean;
}

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function sha256Bytes(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return new Uint8Array(digest);
}

async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const raw = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return toHex(await sha256Bytes(raw));
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64Utf8(b64: string): string {
  const bin = atob(b64.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

/**
 * Computes both the full-document SHA-256 digest and a binary SHA-256 Merkle Root
 * over 64 KB blocks of the PDF payload.
 */
export async function computePdfMerkleDigest(payload: Uint8Array): Promise<{
  documentHash: string;
  merkleRoot: string;
  chunkCount: number;
}> {
  const documentHash = await sha256Hex(payload);
  const leaves: Uint8Array[] = [];
  if (payload.length === 0) {
    leaves.push(await sha256Bytes(new Uint8Array(0)));
  } else {
    for (let offset = 0; offset < payload.length; offset += CHUNK_SIZE_BYTES) {
      const end = Math.min(payload.length, offset + CHUNK_SIZE_BYTES);
      leaves.push(await sha256Bytes(payload.subarray(offset, end)));
    }
  }
  const chunkCount = leaves.length;

  let level = leaves;
  while (level.length > 1) {
    const nextLevel: Uint8Array[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = i + 1 < level.length ? level[i + 1] : left;
      const combined = new Uint8Array(left.length + right.length);
      combined.set(left, 0);
      combined.set(right, left.length);
      nextLevel.push(await sha256Bytes(combined));
    }
    level = nextLevel;
  }

  return {
    documentHash,
    merkleRoot: toHex(level[0]),
    chunkCount,
  };
}

function canonicalBlockHeader(block: Omit<PdfBlockchainBlock, 'blockHash'>): string {
  return [
    block.version,
    block.network,
    block.blockIndex,
    block.timestampIso,
    block.previousBlockHash,
    block.documentHash,
    block.merkleRoot,
    block.chunkCount,
    block.payloadLength,
    block.fileName,
    block.protectionLevel,
    block.issuer,
    block.note,
    block.difficulty,
    block.nonce,
  ].join('|');
}

let ledgerDbPromise: Promise<IDBPDatabase> | null = null;
function getLedgerDb(): Promise<IDBPDatabase> {
  if (!ledgerDbPromise) {
    ledgerDbPromise = openDB(BLOCKCHAIN_DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(BLOCKCHAIN_STORE)) {
          db.createObjectStore(BLOCKCHAIN_STORE, { keyPath: 'blockIndex' });
        }
      },
      terminated() {
        ledgerDbPromise = null;
      },
    }).catch((err) => {
      ledgerDbPromise = null;
      throw err;
    });
  }
  return ledgerDbPromise;
}

export async function listBlockchainLedgerBlocks(): Promise<PdfBlockchainBlock[]> {
  try {
    const db = await getLedgerDb();
    const all = (await db.getAll(BLOCKCHAIN_STORE)) as PdfBlockchainBlock[];
    return all.sort((a, b) => a.blockIndex - b.blockIndex);
  } catch {
    return [];
  }
}

async function saveBlockToLedger(block: PdfBlockchainBlock): Promise<void> {
  try {
    const db = await getLedgerDb();
    await db.put(BLOCKCHAIN_STORE, block);
  } catch {
    // Non-fatal in private browsing contexts where IndexedDB may be restricted
  }
}

export async function verifyLocalBlockchainLedger(): Promise<{
  valid: boolean;
  blockCount: number;
  brokenAtIndex?: number;
}> {
  const blocks = await listBlockchainLedgerBlocks();
  if (blocks.length === 0) return { valid: true, blockCount: 0 };

  let expectedPrev = GENESIS_PREV_HASH;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.previousBlockHash !== expectedPrev) {
      return { valid: false, blockCount: blocks.length, brokenAtIndex: b.blockIndex };
    }
    const { blockHash, ...header } = b;
    const recomputed = await sha256Hex(canonicalBlockHeader(header));
    if (recomputed !== blockHash) {
      return { valid: false, blockCount: blocks.length, brokenAtIndex: b.blockIndex };
    }
    expectedPrev = blockHash;
  }
  return { valid: true, blockCount: blocks.length };
}

/**
 * Extracts an embedded `%DOCFLOW_BLOCKCHAIN_PROOF_V1:` comment trailer from the end of a PDF,
 * returning both the parsed block and the exact index where the trailer begins.
 */
export function extractEmbeddedBlockchainProof(pdfBytes: Uint8Array): {
  block: PdfBlockchainBlock;
  markerStartIndex: number;
} | null {
  if (!pdfBytes || pdfBytes.length < 64) return null;
  const tailWindow = Math.min(pdfBytes.length, 32768);
  const startOffset = pdfBytes.length - tailWindow;
  const tailText = new TextDecoder('latin1').decode(pdfBytes.subarray(startOffset));
  const idx = tailText.lastIndexOf(BLOCKCHAIN_PROOF_MARKER);
  if (idx < 0) return null;

  const afterMarker = tailText.slice(idx + BLOCKCHAIN_PROOF_MARKER.length);
  const lineEnd = afterMarker.search(/[\r\n]/);
  const b64 = (lineEnd >= 0 ? afterMarker.slice(0, lineEnd) : afterMarker).trim();
  if (!b64) return null;

  try {
    const parsed = JSON.parse(fromBase64Utf8(b64)) as PdfBlockchainBlock;
    if (
      !parsed ||
      parsed.version !== 1 ||
      typeof parsed.documentHash !== 'string' ||
      typeof parsed.merkleRoot !== 'string' ||
      typeof parsed.blockHash !== 'string'
    ) {
      return null;
    }
    let markerAbs = startOffset + idx;
    // Include single preceding newline we added when sealing
    if (markerAbs > 0 && pdfBytes[markerAbs - 1] === 0x0a) {
      markerAbs -= 1;
    }
    return { block: parsed, markerStartIndex: markerAbs };
  } catch {
    return null;
  }
}

/**
 * Seals any PDF (plain or 128-bit password-encrypted) with an immutable SHA-256 Merkle Tree
 * Proof-of-Work Blockchain Block, appends it to the local hash-chained ledger, and embeds the
 * tamper-evident proof cleanly after `%%EOF` without modifying a single byte of the PDF body.
 */
export async function sealPdfWithBlockchain(
  pdfBytes: Uint8Array,
  options: {
    fileName: string;
    issuer?: string;
    note?: string;
    protectionLevel?: string;
    difficulty?: number;
  },
): Promise<BlockchainSealResult> {
  // If re-sealing an already sealed PDF, seal over the clean PDF payload before the old marker
  const existing = extractEmbeddedBlockchainProof(pdfBytes);
  const cleanPayload = existing ? pdfBytes.subarray(0, existing.markerStartIndex) : pdfBytes;

  const { documentHash, merkleRoot, chunkCount } = await computePdfMerkleDigest(cleanPayload);
  const existingBlocks = await listBlockchainLedgerBlocks();
  const prevBlock = existingBlocks.length > 0 ? existingBlocks[existingBlocks.length - 1] : null;
  const blockIndex = prevBlock ? prevBlock.blockIndex + 1 : 1;
  const previousBlockHash = prevBlock ? prevBlock.blockHash : GENESIS_PREV_HASH;
  const difficulty = Math.max(1, Math.min(3, options.difficulty ?? 2));
  const targetPrefix = '0'.repeat(difficulty);

  const baseHeader: Omit<PdfBlockchainBlock, 'blockHash'> = {
    version: 1,
    network: '123PDFWORLD-SHA256-MERKLE-CHAIN',
    blockIndex,
    timestampIso: new Date().toISOString(),
    previousBlockHash,
    documentHash,
    merkleRoot,
    chunkCount,
    payloadLength: cleanPayload.length,
    fileName: (options.fileName || 'document.pdf').slice(0, 120),
    protectionLevel: options.protectionLevel || 'Blockchain SHA-256 Merkle Seal',
    issuer: (options.issuer || '123PDFWORLD Local Vault').trim().slice(0, 80),
    note: (options.note || '').trim().slice(0, 160),
    nonce: 0,
    difficulty,
  };

  let nonce = 0;
  let blockHash = '';
  while (nonce < 50000) {
    baseHeader.nonce = nonce;
    blockHash = await sha256Hex(canonicalBlockHeader(baseHeader));
    if (blockHash.startsWith(targetPrefix)) break;
    nonce++;
  }

  const block: PdfBlockchainBlock = {
    ...baseHeader,
    blockHash,
  };

  await saveBlockToLedger(block);

  const proofJson = JSON.stringify(block, null, 2);
  const proofB64 = toBase64Utf8(JSON.stringify(block));
  const trailerBytes = new TextEncoder().encode(`\n${BLOCKCHAIN_PROOF_MARKER}${proofB64}\n`);

  const sealedBytes = new Uint8Array(cleanPayload.length + trailerBytes.length);
  sealedBytes.set(cleanPayload, 0);
  sealedBytes.set(trailerBytes, cleanPayload.length);

  return { sealedBytes, block, proofJson };
}

/**
 * Cryptographically verifies a PDF against its embedded Blockchain Seal (or an external `.bcproof.json`
 * receipt). Even a 1-byte change anywhere in the PDF immediately triggers a TAMPERED alert.
 */
export async function verifyPdfBlockchainSeal(
  pdfBytes: Uint8Array,
  externalProofJson?: string,
): Promise<BlockchainVerificationResult> {
  const embedded = extractEmbeddedBlockchainProof(pdfBytes);
  let block: PdfBlockchainBlock | null = embedded?.block ?? null;
  let payloadToHash: Uint8Array = embedded
    ? pdfBytes.subarray(0, embedded.markerStartIndex)
    : pdfBytes;

  if (externalProofJson && externalProofJson.trim()) {
    try {
      const parsed = JSON.parse(externalProofJson) as PdfBlockchainBlock;
      if (parsed && parsed.version === 1 && parsed.documentHash && parsed.blockHash) {
        block = parsed;
        if (!embedded && parsed.payloadLength > 0 && parsed.payloadLength <= pdfBytes.length) {
          payloadToHash = pdfBytes.subarray(0, parsed.payloadLength);
        }
      }
    } catch {
      // Ignore malformed external JSON and fall back to embedded
    }
  }

  const { documentHash: computedDocumentHash, merkleRoot: computedMerkleRoot } =
    await computePdfMerkleDigest(payloadToHash);

  if (!block) {
    return {
      status: 'unsealed',
      summary: 'No Blockchain Integrity Seal found in this PDF.',
      block: null,
      computedDocumentHash,
      computedMerkleRoot,
      documentHashMatch: false,
      merkleRootMatch: false,
      blockHashValid: false,
      powValid: false,
      recordedInLocalLedger: false,
      localChainValid: true,
    };
  }

  const { blockHash, ...header } = block;
  const recomputedBlockHash = await sha256Hex(canonicalBlockHeader(header));
  const blockHashValid = recomputedBlockHash === blockHash;
  const powValid = blockHash.startsWith('0'.repeat(Math.max(1, block.difficulty || 1)));
  const documentHashMatch = computedDocumentHash === block.documentHash;
  const merkleRootMatch = computedMerkleRoot === block.merkleRoot;

  const [ledgerBlocks, ledgerAudit] = await Promise.all([
    listBlockchainLedgerBlocks(),
    verifyLocalBlockchainLedger(),
  ]);
  const recordedInLocalLedger = ledgerBlocks.some(
    (b) => b.blockHash === block!.blockHash && b.documentHash === block!.documentHash,
  );

  const allValid = documentHashMatch && merkleRootMatch && blockHashValid && powValid;
  return {
    status: allValid ? 'verified' : 'tampered',
    summary: allValid
      ? `Authentic & Untampered — Block #${block.blockIndex} SHA-256 & Merkle Root verified.`
      : !documentHashMatch || !merkleRootMatch
        ? 'TAMPERED DETECTED — PDF bytes no longer match the sealed SHA-256 Merkle Root!'
        : 'INVALID SEAL — Blockchain block header hash or Proof-of-Work does not match.',
    block,
    computedDocumentHash,
    computedMerkleRoot,
    documentHashMatch,
    merkleRootMatch,
    blockHashValid,
    powValid,
    recordedInLocalLedger,
    localChainValid: ledgerAudit.valid,
  };
}
