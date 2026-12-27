# Publishing 123PDFWORLD Reader to Flathub

This folder contains the complete, Flathub-ready Flatpak submission package for **123PDFWORLD Reader** (`com._123pdfworld.Reader`).

> **Why `com._123pdfworld.Reader`?**
> D-Bus and Flatpak application IDs forbid segments starting with a digit, so Flathub specifies prefixing numeric domains (`123pdfworld.com`) with an underscore (`_123pdfworld`).

## Included Submission Files

Copy these 7 files into your `flathub/flathub` pull request:

- `com._123pdfworld.Reader.yml` — Flatpak manifest (`org.electronjs.Electron2.BaseApp` 26.08, `x86_64` `.deb` repackage with `zypak-wrapper` and `flathubbot` auto-update metadata)
- `com._123pdfworld.Reader.metainfo.xml` — AppStream metadata, OARS rating, release notes, and verified 1280×800 screenshots
- `com._123pdfworld.Reader.desktop` — Freedesktop `.desktop` launcher with `application/pdf` association
- `com._123pdfworld.Reader.svg` — Scalable vector application icon
- `com._123pdfworld.Reader.png` — 512×512 PNG application icon
- `123pdfworld-reader.sh` — Sandboxed `zypak-wrapper` launcher (auto-disables in-app Electron updater)
- `flathub.json` — Restricts Flathub builders to `x86_64`

## 1. Test & Lint via GitHub Actions (No Linux PC Required)

Run **Actions → Build & Lint Flathub Flatpak (`com._123pdfworld.Reader`)** in your GitHub repository. It runs Flathub's official `flatpak-builder-lint` on the manifest, AppStream metainfo, and built OSTree repo, and uploads a standalone `.flatpak` bundle you can test or attach to releases.

Or run locally on any Linux machine:

```bash
flatpak install -y flathub org.flatpak.Builder org.freedesktop.Platform//26.08 org.freedesktop.Sdk//26.08 org.electronjs.Electron2.BaseApp//26.08
flatpak run --command=flatpak-builder-lint org.flatpak.Builder manifest com._123pdfworld.Reader.yml
flatpak run --command=flathub-build org.flatpak.Builder --install com._123pdfworld.Reader.yml
flatpak run com._123pdfworld.Reader
```

## 2. Submit Pull Request to Flathub

1. Fork [`https://github.com/flathub/flathub`](https://github.com/flathub/flathub) on GitHub (uncheck *"Copy the master branch only"* so you get the `new-pr` branch).
2. Create a new branch named **`com._123pdfworld.Reader`** based on **`new-pr`** (Flathub requires new app PRs to target `new-pr`, **not** `master`).
3. Add the 7 files listed above to the root of that branch.
4. Open a Pull Request from your branch into `flathub/flathub` → **`new-pr`**.
5. Wait for `@flathubbot` to run the automated build and `flatpak-builder-lint` check, then address any reviewer comments.

## 3. Domain Verification (Verified Badge on Flathub)

After your Flathub repository is created and published, sign in to [flathub.org](https://flathub.org) → **Developer Portal** → **Verify App** → **Website verification**, and add the token Flathub gives you into `public/.well-known/org.flathub.VerifiedApps.txt` (deployed to `https://123pdfworld.com/.well-known/org.flathub.VerifiedApps.txt`).
