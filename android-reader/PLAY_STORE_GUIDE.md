# 123PDFWORLD Reader — Google Play Store Publishing Guide (.aab)

## 1. Create a Permanent Upload Keystore (One-Time Setup)
Google Play requires every future update of `com.pdfworld.reader` to be signed with the same upload key. Run this once on your machine or Cloud Shell and back up the `.jks` file safely:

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
- **Package Name:** `com.pdfworld.reader`
- **Upload File:** `123PDFWORLD-Reader-Android-<version>-PlayStore.aab`
- **Privacy Policy URL:** `https://123pdfworld.com/privacy`
- **Support Email:** `ceo@123pdfworld.com`
- **Data Safety:** Does not collect or share user data (all PDF viewing, OCR, Read Aloud, locking, and certificate signing run 100% locally on the device).
- **Play App Signing:** Keep Google Play App Signing enabled (Google manages the app signing key while your keystore acts as the upload key).

## 4. Fixing "Your Android App Bundle is signed with the wrong key"
If Play Console expects a different SHA-1 (for example, an earlier `.aab` was built with a temporary CI keystore before `ANDROID_KEYSTORE_BASE64` was saved):
1. **Check if you already have the expected `.jks` locally:**
   Run `keytool -list -v -keystore your-key.jks` and check whether its `SHA1` matches the fingerprint expected by Play Console. If it matches, encode that `.jks` (`base64 -w 0 your-key.jks > keystore.b64`) and set all 4 `ANDROID_*` secrets in GitHub.
2. **If the previous upload key was temporary or lost (Upload Key Reset):**
   - Generate your permanent `docflow-upload.jks` (Section 1) and add the 4 `ANDROID_*` secrets to **GitHub → Settings → Secrets and variables → Actions**.
   - Export its public upload certificate:
     ```bash
     keytool -export -rfc -keystore docflow-upload.jks -alias docflow-reader -file upload_certificate.pem
     ```
   - In **Google Play Console → Test and release → Setup → App integrity → App signing**, click **Request upload key reset**, upload `upload_certificate.pem`, and wait for Google's confirmation email before uploading the newly built `.aab`.
