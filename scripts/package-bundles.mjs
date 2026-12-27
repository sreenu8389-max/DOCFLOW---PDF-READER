import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const HOSTING_BUNDLE_DIR = path.join(ROOT, 'hosting-bundle');
const HOSTING_ZIP = path.join(HOSTING_BUNDLE_DIR, 'docflow-firebase-hosting.zip');
const CHROME_EXT_ZIP = path.join(HOSTING_BUNDLE_DIR, '123pdfworld-chrome-extension.zip');

// Keep the Firebase Hosting ZIP comfortably under 30 MiB so AI Studio workspace
// snapshots and Cloud Run persistence never skip or revert the bundle file.
const MAX_HOSTING_ZIP_MB = 30;

const REQUIRED_ROOT_FILES = ['firebase.json', '.firebaserc', 'firestore.rules'];

for (const rel of REQUIRED_ROOT_FILES) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    throw new Error(`Missing required Firebase config file: ${rel}`);
  }
}
if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  throw new Error('Missing dist/index.html — run "npm run build" first.');
}

fs.mkdirSync(HOSTING_BUNDLE_DIR, { recursive: true });

// Package Firebase Hosting ZIP with firebase.json, .firebaserc, firestore.rules at root + dist/ folder
// Excludes duplicate dist/src/assets copies (already Vite-bundled in dist/assets/)
// and private chat-uploaded PDFs under dist/assets/aistudio/*.pdf.
const pyScript = `
import os, sys, zipfile

root, hosting_zip, chrome_zip, max_mb = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])

def should_exclude_dist_rel(rel_posix: str) -> bool:
    # Already Vite-bundled & hashed in dist/assets/
    if rel_posix.startswith('dist/src/assets/'):
        return True
    # Never publish private chat-uploaded docs or screenshots (keep only the referenced donation QR image)
    if rel_posix.startswith('dist/assets/aistudio/') and not rel_posix.endswith('WhatsApp_Image_2026-12-23_at_12.23.12_AM_3c6b921e.jpeg'):
        return True
    return False

tmp_hosting_zip = hosting_zip + '.tmp'
with zipfile.ZipFile(tmp_hosting_zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for cfg in ['firebase.json', '.firebaserc', 'firestore.rules']:
        full = os.path.join(root, cfg)
        if os.path.isfile(full):
            zf.write(full, cfg)
    dist_dir = os.path.join(root, 'dist')
    for dirpath, _, filenames in os.walk(dist_dir):
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            arc = os.path.relpath(full, root).replace(os.sep, '/')
            if should_exclude_dist_rel(arc):
                continue
            zf.write(full, arc)

os.replace(tmp_hosting_zip, hosting_zip)

# Verify required entries and size limit inside the Firebase Hosting ZIP
with zipfile.ZipFile(hosting_zip, 'r') as zf:
    names = set(zf.namelist())
    for must_have in ['firebase.json', '.firebaserc', 'firestore.rules', 'dist/index.html']:
        if must_have not in names:
            raise RuntimeError(f'VERIFICATION FAILED: {must_have} missing from {hosting_zip}')
    size_mb = os.path.getsize(hosting_zip) / (1024 * 1024)
    print(f'Verified {hosting_zip}: {size_mb:.2f} MB ({len(names)} files)')
    top_entries = sorted({n.split('/')[0] for n in names})
    print('Top-level ZIP entries:', top_entries)
    if size_mb > max_mb:
        raise RuntimeError(
            f'VERIFICATION FAILED: {hosting_zip} is {size_mb:.2f} MB (limit {max_mb:.2f} MB). '
            'Oversized bundles can be skipped by workspace sync.'
        )

chrome_dir = os.path.join(root, 'chrome-extension')
if os.path.isdir(chrome_dir):
    tmp_chrome_zip = chrome_zip + '.tmp'
    with zipfile.ZipFile(tmp_chrome_zip, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for dirpath, _, filenames in os.walk(chrome_dir):
            for fn in filenames:
                full = os.path.join(dirpath, fn)
                arc = os.path.relpath(full, chrome_dir).replace(os.sep, '/')
                zf.write(full, arc)
    os.replace(tmp_chrome_zip, chrome_zip)
    print(f'Verified {chrome_zip}: {os.path.getsize(chrome_zip)/(1024*1024):.2f} MB')
`;

execFileSync('python3', ['-c', pyScript, ROOT, HOSTING_ZIP, CHROME_EXT_ZIP, String(MAX_HOSTING_ZIP_MB)], {
  stdio: 'inherit',
});
