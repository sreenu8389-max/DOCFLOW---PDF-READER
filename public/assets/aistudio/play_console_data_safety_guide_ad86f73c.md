# Google Play Console — Privacy Policy, Data Safety & Subscription Rollout Guide

**App Name:** Asta Chamma  
**Package ID:** `com.aistudio.jiggyboard.svsiwn`  
**Developer:** Vikasit Bharat Technologies (`ceo@123pdfworld.com`)

---

## 1. Host Privacy Policy & Account Deletion URL

1. Upload `store_assets/privacy_policy.html` to your website at:
   - **Privacy Policy URL:** `https://123pdfworld.com/astachamma/privacy-policy`
   - **Account Deletion URL (Data Safety form):** `https://123pdfworld.com/astachamma/privacy-policy#account-deletion`
2. Paste the Privacy Policy URL into **Play Console → Policy → App content → Privacy policy**.

---

## 2. Google Play Console — Data Safety Form Answers

Fill out **Play Console → Policy → App content → Data safety** with the following exact selections matching your APK's SDKs (`Firebase Auth`, `Cloud Firestore`, `Google Play Billing`, `Google AdMob`, and optional `RECORD_AUDIO` live voice chat):

### Overview Questions
- **Does your app collect or share any of the required user data types?** → **Yes**
- **Is all of the user data collected by your app encrypted in transit?** → **Yes** (HTTPS/TLS for Firebase, Play Billing, and AdMob)
- **Do you provide a way for users to request that their data is deleted?** → **Yes**
  - Account deletion URL: `https://123pdfworld.com/astachamma/privacy-policy#account-deletion`
- **Does your app allow users to create an account?** → **Yes** (Optional Google Sign-In via Firebase Auth for Online Play)

### Data Types to Declare

| Category | Data Type | Collected? | Shared? | Ephemeral? | Required or Optional? | Purposes |
|---|---|---|---|---|---|---|
| **Personal info** | **Name** (Display name / Google profile name) | Yes | No | No | Optional (Online play only) | App functionality, Account management |
| **Personal info** | **Email address** (Google Sign-In) | Yes | No | No | Optional (Online play only) | Account management |
| **Personal info** | **User IDs** (Firebase Auth UID) | Yes | No | No | Optional (Online play only) | App functionality, Account management |
| **Financial info** | **Purchase history** (Google Play subscription entitlement) | Yes | No | No | Optional (Subscribers only) | App functionality, Account management |
| **Audio** | **Voice or sound recordings** (Live match voice chat) | Yes | No | **Yes** (processed ephemerally in active room) | Optional (User grants Mic permission) | App functionality |
| **App activity** | **App interactions** (Online match stats, AdMob ad interactions) | Yes | Yes (AdMob) | No | Collected automatically / Online | App functionality, Advertising or marketing, Analytics |
| **App info and performance** | **Crash logs / Diagnostics** (Google Play Services / AdMob) | Yes | Yes (AdMob) | No | Collected automatically | Analytics, Advertising or marketing, Fraud prevention & compliance |
| **Device or other IDs** | **Device or other IDs** (Android Advertising ID `AD_ID` via AdMob) | Yes | Yes (AdMob) | No | Collected automatically (Free tier) | Advertising or marketing, Analytics, Fraud prevention & compliance |
| **Location** | **Approximate location** (Derived by AdMob from IP) | Yes | Yes (AdMob) | No | Collected automatically (Free tier) | Advertising or marketing, Analytics |

> **Important Note on Advertising ID Declaration:** In **Play Console → App content → Advertising ID**, select **Yes** and check **Advertising or marketing** and **Analytics** because `com.google.android.gms.permission.AD_ID` and Google Mobile Ads (`play-services-ads`) are included in the app.

---

## 3. Google Play Console — Subscriptions Setup Checklist

Go to **Play Console → Monetize with Play → Products → Subscriptions**:

1. **Create Subscription #1**
   - **Product ID:** `asta_chamma_premium_monthly`
   - **Name:** Asta Chamma Premium (Monthly)
   - **Base Plan:** Monthly auto-renewing, set your regional prices.
   - **Offer:** Add a **7-day Free Trial** (`P7D`) for new subscribers (`New customer acquisition`).
   - Activate both the Base Plan and the Offer.

2. **Create Subscription #2**
   - **Product ID:** `asta_chamma_premium_yearly`
   - **Name:** Asta Chamma Premium (Yearly)
   - **Base Plan:** Yearly auto-renewing, set your regional prices.
   - **Offer:** Add a **7-day Free Trial** (`P7D`) for new subscribers (`New customer acquisition`).
   - Activate both the Base Plan and the Offer.

3. **Before Submitting Production Build**
   - Test both SKUs using **Play Console → Setup → License testing** (add tester Gmail accounts) on an Internal Testing track.
   - Verify the in-app Subscription screen displays live Play Store prices, 7-day free trial text, auto-renewal & cancellation disclosure, Privacy Policy, and Subscription Terms.
   - **Play Billing Policy Reminder:** Remove or disable any local client-side promo bypass (`AdminFree`) before releasing to the public Production track, and use Google Play Promo Codes or License Testers instead.

---

## 4. Digital Asset Links (`123pdfworld.com`) for Clickable Invite Links

Host this JSON file at `https://123pdfworld.com/.well-known/assetlinks.json` (replace `<YOUR_PLAY_APP_SIGNING_SHA256>` with the SHA-256 certificate fingerprint from **Play Console → Setup → App signing**):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.aistudio.jiggyboard.svsiwn",
      "sha256_cert_fingerprints": [
        "<YOUR_PLAY_APP_SIGNING_SHA256>"
      ]
    }
  }
]
```
