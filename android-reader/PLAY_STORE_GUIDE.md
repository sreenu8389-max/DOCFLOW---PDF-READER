# 123PDFWORLD Reader — Google Play Store Publishing Guide (.aab)

## 1. Create a Permanent Upload Keystore (One-Time Setup)
Google Play requires every future update of `online.docflowpdf.reader` to be signed with the same upload key. Run this once on your machine or Cloud Shell and back up the `.jks` file safely:

```bash
keytool -genkeypair -v \
  -keystore docflow-upload.jks \
  -alias docflow-reader \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=123PDFWORLD Reader, O=123pdfworld.com, C=IN"

base64 -w 0 docflow-upload.jks > keystore.b64
```

Add these 4 repository secrets under **GitHub → Settings → Secrets and variables → Actions**:
- `ANDROID_KEYSTORE_BASE64` — contents of `keystore.b64`
- `ANDROID_KEY_ALIAS` — `docflow-reader`
- `ANDROID_KEYSTORE_PASSWORD` — your chosen keystore password
- `ANDROID_KEY_PASSWORD` — your chosen key password

## 2. Build the Signed Play Store `.aab`
Trigger **Actions → Build & Publish 123PDFWORLD Standalone Readers** (or push a version tag like `v1.2.2`).
Download the **`123PDFWORLD-Reader-Android-PlayStore-aab`** artifact (`123PDFWORLD-Reader-Android-<version>-PlayStore.aab`, targeting **Android 15 / API 35**).

## 3. Upload in Google Play Console
- **App Name:** `123PDFWORLD – Offline PDF Reader`
- **Package Name:** `online.docflowpdf.reader`
- **Upload File:** `123PDFWORLD-Reader-Android-<version>-PlayStore.aab`
- **Privacy Policy URL:** `https://123pdfworld.com/privacy`
- **Support Email:** `ceo@123pdfworld.com`
- **Data Safety:** Does not collect or share user data (all PDF viewing, OCR, Read Aloud, locking, and certificate signing run 100% locally on the device).
- **Play App Signing:** Keep Google Play App Signing enabled (Google manages the app signing key while your keystore acts as the upload key).
