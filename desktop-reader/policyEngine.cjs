'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const MAX_POLICY_BYTES = 64 * 1024;
const LOW_RAM_AUTO_THRESHOLD_BYTES = 4.5 * 1024 * 1024 * 1024; // <= 4.5 GB RAM triggers low-RAM optimizations
const VERY_LOW_RAM_THRESHOLD_BYTES = 2.5 * 1024 * 1024 * 1024; // <= 2.5 GB RAM uses tighter V8 heap cap

/**
 * Safely reads and parses a JSON policy file up to 64 KB.
 * Never throws on missing or malformed admin policy files.
 */
function safeReadPolicyJson(filePath) {
  if (!filePath || typeof filePath !== 'string') return null;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0 || stat.size > MAX_POLICY_BYTES) {
      return null;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseBoolEnv(val) {
  if (typeof val !== 'string') return undefined;
  const norm = val.trim().toLowerCase();
  if (norm === '1' || norm === 'true' || norm === 'yes' || norm === 'on') return true;
  if (norm === '0' || norm === 'false' || norm === 'no' || norm === 'off') return false;
  return undefined;
}

/**
 * Returns the canonical system-wide IT policy path for the current OS.
 * On BOSS Linux / Debian / Ubuntu: /etc/123pdfworld/policy.json
 * On Windows: %ProgramData%\123PDFWORLD\policy.json
 */
function getSystemPolicyPath(platform = process.platform, env = process.env) {
  if (platform === 'win32') {
    const programData = env.ProgramData || 'C:\\ProgramData';
    return path.join(programData, '123PDFWORLD', 'policy.json');
  }
  return '/etc/123pdfworld/policy.json';
}

/**
 * Resolves the effective security & hardware runtime policy.
 * Precedence (highest to lowest):
 *   1. CLI flags (--airgap, --low-ram, --disable-gpu)
 *   2. Environment variables (DOCFLOW_AIRGAP, DOCFLOW_LOW_RAM, DOCFLOW_DISABLE_UPDATES)
 *   3. System IT admin policy (/etc/123pdfworld/policy.json)
 *   4. Bundled build profile (airgap-profile.json for BOSS Linux Air-Gap .deb)
 *   5. Auto hardware detection (total RAM <= 4.5 GB)
 */
function resolveDesktopPolicy(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv;
  const env = options.env || process.env;
  const platform = options.platform || process.platform;
  const totalRamBytes =
    typeof options.totalRamBytes === 'number' && options.totalRamBytes > 0
      ? options.totalRamBytes
      : os.totalmem();
  const bundledProfilePath =
    options.bundledProfilePath || path.join(__dirname, 'airgap-profile.json');
  const systemPolicyPath =
    options.systemPolicyPath || getSystemPolicyPath(platform, env);

  const bundled = safeReadPolicyJson(bundledProfilePath);
  const sysPolicy = safeReadPolicyJson(systemPolicyPath);

  const sources = [];
  if (bundled) sources.push('bundled-profile');
  if (sysPolicy) sources.push('system-policy');

  // Determine Air-Gap Mode
  let airGapMode = false;
  if (bundled && typeof bundled.airGapMode === 'boolean') {
    airGapMode = bundled.airGapMode;
  }
  if (sysPolicy && typeof sysPolicy.airGapMode === 'boolean') {
    airGapMode = sysPolicy.airGapMode;
  }
  const envAirGap = parseBoolEnv(env.DOCFLOW_AIRGAP);
  if (envAirGap !== undefined) {
    airGapMode = envAirGap;
    sources.push('env');
  }
  if (argv.includes('--airgap') || argv.includes('--offline-only')) {
    airGapMode = true;
    sources.push('cli');
  }

  // Granular controls (Air-Gap mode forces all outbound network controls off)
  let disableUpdates = airGapMode;
  let disableExternalLinks = airGapMode;
  let disableWebHandoff = airGapMode;
  let disableUsbBridgeCors = airGapMode;

  for (const cfg of [bundled, sysPolicy]) {
    if (!cfg) continue;
    if (typeof cfg.disableUpdates === 'boolean') disableUpdates = disableUpdates || cfg.disableUpdates;
    if (typeof cfg.disableExternalLinks === 'boolean') {
      disableExternalLinks = disableExternalLinks || cfg.disableExternalLinks;
    }
    if (typeof cfg.disableWebHandoff === 'boolean') {
      disableWebHandoff = disableWebHandoff || cfg.disableWebHandoff;
    }
    if (typeof cfg.disableUsbBridgeCors === 'boolean') {
      disableUsbBridgeCors = disableUsbBridgeCors || cfg.disableUsbBridgeCors;
    }
  }

  const envDisableUpdates = parseBoolEnv(env.DOCFLOW_DISABLE_UPDATES);
  if (envDisableUpdates === true || Boolean(env.FLATPAK_ID)) disableUpdates = true;

  // Low-RAM hardware optimization (auto-enabled on <= 4.5 GB RAM terminals like 2-4 GB BOSS desktops)
  const autoLowRam = totalRamBytes <= LOW_RAM_AUTO_THRESHOLD_BYTES;
  let lowRamMode = autoLowRam;

  for (const cfg of [bundled, sysPolicy]) {
    if (!cfg) continue;
    if (typeof cfg.lowRamMode === 'boolean') {
      lowRamMode = cfg.lowRamMode;
    } else if (cfg.lowRamMode === 'auto') {
      lowRamMode = autoLowRam;
    }
  }
  const envLowRam = parseBoolEnv(env.DOCFLOW_LOW_RAM);
  if (envLowRam !== undefined) lowRamMode = envLowRam;
  if (argv.includes('--low-ram')) lowRamMode = true;

  let disableGpu = false;
  for (const cfg of [bundled, sysPolicy]) {
    if (cfg && typeof cfg.disableGpu === 'boolean') disableGpu = cfg.disableGpu;
  }
  if (parseBoolEnv(env.DOCFLOW_DISABLE_GPU) === true || argv.includes('--disable-gpu')) {
    disableGpu = true;
  }

  const totalRamMb = Math.round(totalRamBytes / (1024 * 1024));
  const v8MaxOldSpaceMb =
    totalRamBytes <= VERY_LOW_RAM_THRESHOLD_BYTES
      ? 384
      : lowRamMode
        ? 512
        : 0;

  return Object.freeze({
    airGapMode,
    disableUpdates: airGapMode || disableUpdates,
    disableExternalLinks: airGapMode || disableExternalLinks,
    disableWebHandoff: airGapMode || disableWebHandoff,
    disableUsbBridgeCors: airGapMode || disableUsbBridgeCors,
    lowRamMode,
    disableGpu,
    v8MaxOldSpaceMb,
    totalRamMb,
    policySource: sources.length > 0 ? sources.join('+') : 'default',
    systemPolicyPath,
  });
}

/**
 * Strict URL allowlist used by Electron's webRequest firewall in Air-Gap mode.
 * Allows ONLY local loopback HTTP (127.0.0.1 / localhost) and in-memory data/blob URLs.
 * Rejects all remote HTTP/HTTPS/WS/WSS/FTP requests to guarantee zero outbound packets on NICNET.
 */
function isAllowedAirGapUrl(rawUrl, allowedLocalOrigin = '') {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  const proto = parsed.protocol.toLowerCase();
  if (proto === 'blob:' || proto === 'data:' || proto === 'about:') {
    return true;
  }

  if (proto === 'http:') {
    const host = parsed.hostname.toLowerCase();
    if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
      if (allowedLocalOrigin) {
        try {
          const allowed = new URL(allowedLocalOrigin);
          // Permit the app's own loopback reader server port and local USB/scanner loopback bridge (47219)
          const port = parsed.port || '80';
          const allowedPort = allowed.port || '80';
          return port === allowedPort || port === '47219';
        } catch {
          return true;
        }
      }
      return true;
    }
    return false;
  }

  // Block https:, ws:, wss:, ftp:, file: remote/external access
  return false;
}

/**
 * Applies Chromium/Electron command-line switches BEFORE app.whenReady()
 * to eliminate silent browser background pings and fit comfortably inside 2-4 GB RAM Linux desktops.
 */
function applyElectronRuntimeSwitches(app, policy) {
  if (!app || !app.commandLine) return;

  // Always disable Chromium background telemetry/updater pings when updates are disabled or air-gapped
  if (policy.airGapMode || policy.disableUpdates) {
    app.commandLine.appendSwitch('disable-background-networking');
    app.commandLine.appendSwitch('disable-component-update');
    app.commandLine.appendSwitch('disable-domain-reliability');
    app.commandLine.appendSwitch('disable-sync');
    app.commandLine.appendSwitch('no-pings');
    app.commandLine.appendSwitch('disable-features', 'MediaRouter,AutofillServerCommunication,OptimizationHints');
  }

  // Linux /dev/shm on modest BOSS/Debian desktops is often small; avoid renderer OOM crashes
  if (process.platform === 'linux') {
    app.commandLine.appendSwitch('disable-dev-shm-usage');
  }

  // Low-RAM (2-4 GB) desktop optimizations
  if (policy.lowRamMode) {
    if (policy.v8MaxOldSpaceMb > 0) {
      app.commandLine.appendSwitch('js-flags', `--max-old-space-size=${policy.v8MaxOldSpaceMb}`);
    }
    app.commandLine.appendSwitch('renderer-process-limit', '2');
    app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
    app.commandLine.appendSwitch('disk-cache-size', String(16 * 1024 * 1024));
  }

  if (policy.disableGpu) {
    app.disableHardwareAcceleration();
  }
}

module.exports = {
  resolveDesktopPolicy,
  isAllowedAirGapUrl,
  applyElectronRuntimeSwitches,
  getSystemPolicyPath,
  safeReadPolicyJson,
};
