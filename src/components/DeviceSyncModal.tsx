import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Code2,
  Copy,
  Download,
  Globe,
  HardDrive,
  RefreshCw,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { DRIVE_SCOPES } from '../lib/firebase';
import { DOCFLOW_DRIVE_FOLDER_NAME, DOCFLOW_WORKSPACE_INDEX_FILE } from '../lib/googleDrive';
import type { ConnectedDevice } from '../types/docflow';
import { triggerDownload } from '../lib/pdfEngine';
import { GoogleSignInButton } from './GoogleSignInButton';
import { downloadLatestReaderAsset } from './DownloadReaderButton';

interface DeviceSyncModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  driveConnected: boolean;
  devices: ConnectedDevice[];
  currentDeviceId: string;
  isOnline: boolean;
  syncing: boolean;
  keepLoggedIn: boolean;
  onToggleKeepLoggedIn: (next: boolean) => void;
  onSignIn: () => void;
  onSyncNow: () => void;
  onRemoveDevice: (deviceId: string) => void;
}

type ModalTab = 'devices' | 'android-sdk' | 'mobile-web';

const DRIVE_SCOPE = DRIVE_SCOPES[0];

const KOTLIN_DRIVE_SYNC_REPOSITORY = `package com.docflow.android.sync

import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * DocFlow Android <-> DocFlow Web Unified Google Drive Sync Repository
 *
 * Saves and reads PDF files directly inside the user's Google Drive ("My Drive / ${DOCFLOW_DRIVE_FOLDER_NAME}")
 * using the Google Drive API v3 (no Firebase server file storage required).
 *
 * Prerequisites on Android:
 * 1. Enable Google Drive API in Cloud Project: ${firebaseConfig.projectId}
 * 2. Request Google OAuth access token via Google Identity Services AuthorizationClient
 *    with scope: "${DRIVE_SCOPE}"
 * 3. Present an explicit confirmation AlertDialog to the user before calling
 *    overwritePdfInDrive() or deleteFileFromDrive().
 */
class DocFlowDriveSyncRepository {

    companion object {
        const val CLOUD_PROJECT_ID = "${firebaseConfig.projectId}"
        const val WEB_OAUTH_CLIENT_ID = "${firebaseConfig.oAuthClientId}"
        const val DRIVE_SCOPE = "${DRIVE_SCOPE}"
        const val DRIVE_FOLDER_NAME = "${DOCFLOW_DRIVE_FOLDER_NAME}"
        const val WORKSPACE_INDEX_FILE = "${DOCFLOW_WORKSPACE_INDEX_FILE}"

        private const val DRIVE_API_BASE = "https://www.googleapis.com/drive/v3"
        private const val DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3"
    }

    data class DrivePdfEntry(
        val driveFileId: String,
        val docflowId: String,
        val title: String,
        val fileSize: Long,
        val modifiedTime: String,
        val webViewLink: String?,
        val pageCount: Int,
        val sourceType: String,
        val lastPlatform: String
    )

    // Keep the OAuth access token strictly in memory (never write to SharedPreferences)
    @Volatile
    private var inMemoryAccessToken: String? = null
    @Volatile
    private var cachedFolderId: String? = null

    fun setAccessToken(accessToken: String?) {
        inMemoryAccessToken = accessToken
        if (accessToken == null) {
            cachedFolderId = null
        }
    }

    private fun requireToken(): String =
        inMemoryAccessToken ?: throw IllegalStateException("Google Drive not connected. Request Drive permission first.")

    private fun encode(value: String): String = URLEncoder.encode(value, "UTF-8")

    private fun sanitizePdfName(title: String): String {
        val clean = title.replace(Regex("[\\\\\\\\/:*?\\"<>|]"), "_").trim().take(180).ifEmpty { "Untitled" }
        return if (clean.lowercase().endsWith(".pdf")) clean else "\$clean.pdf"
    }

    /**
     * Finds or creates the dedicated "DocFlow" folder in the user's Google Drive.
     */
    suspend fun ensureDocFlowFolder(): String = withContext(Dispatchers.IO) {
        cachedFolderId?.let { return@withContext it }
        val token = requireToken()
        val q = "name='\$DRIVE_FOLDER_NAME' and mimeType='application/vnd.google-apps.folder' and trashed=false"
        val listUrl = "\$DRIVE_API_BASE/files?q=\${encode(q)}&fields=\${encode("files(id,name)")}&spaces=drive&pageSize=10"
        val listJson = JSONObject(executeRequest(listUrl, "GET", token))
        val files = listJson.optJSONArray("files")
        if (files != null && files.length() > 0) {
            val id = files.getJSONObject(0).getString("id")
            cachedFolderId = id
            return@withContext id
        }

        val body = JSONObject()
            .put("name", DRIVE_FOLDER_NAME)
            .put("mimeType", "application/vnd.google-apps.folder")
            .toString()
            .toByteArray(Charsets.UTF_8)
        val created = JSONObject(
            executeRequest("\$DRIVE_API_BASE/files?fields=id", "POST", token, "application/json; charset=UTF-8", body)
        )
        val id = created.getString("id")
        cachedFolderId = id
        id
    }

    /**
     * Lists all PDF files stored in the user's My Drive / DocFlow folder (from both Web and Android).
     */
    suspend fun listDocFlowPdfs(): List<DrivePdfEntry> = withContext(Dispatchers.IO) {
        val token = requireToken()
        val folderId = ensureDocFlowFolder()
        val q = "'\$folderId' in parents and trashed=false and mimeType='application/pdf'"
        val fields = "files(id,name,size,modifiedTime,webViewLink,appProperties)"
        val url = "\$DRIVE_API_BASE/files?q=\${encode(q)}&fields=\${encode(fields)}&orderBy=modifiedTime%20desc&pageSize=200"
        val json = JSONObject(executeRequest(url, "GET", token))
        val arr = json.optJSONArray("files") ?: JSONArray()
        buildList {
            for (i in 0 until arr.length()) {
                val f = arr.getJSONObject(i)
                val props = f.optJSONObject("appProperties")
                val driveId = f.getString("id")
                val rawName = f.optString("name", "Untitled.pdf")
                add(
                    DrivePdfEntry(
                        driveFileId = driveId,
                        docflowId = props?.optString("docflowId")?.takeIf { it.isNotBlank() } ?: "drive_\$driveId",
                        title = props?.optString("title")?.takeIf { it.isNotBlank() } ?: rawName.removeSuffix(".pdf"),
                        fileSize = f.optString("size", "0").toLongOrNull() ?: 0L,
                        modifiedTime = f.optString("modifiedTime", ""),
                        webViewLink = f.optString("webViewLink").takeIf { it.isNotBlank() },
                        pageCount = props?.optString("pageCount")?.toIntOrNull() ?: 1,
                        sourceType = props?.optString("sourceType")?.takeIf { it.isNotBlank() } ?: "upload",
                        lastPlatform = props?.optString("lastPlatform")?.takeIf { it.isNotBlank() } ?: "web"
                    )
                )
            }
        }
    }

    /**
     * Uploads a brand-new PDF file directly into My Drive / DocFlow using multipart upload.
     */
    suspend fun uploadNewPdfToDrive(
        docId: String,
        title: String,
        pdfBytes: ByteArray,
        pageCount: Int,
        sourceType: String = "scan",
        folderIdMeta: String = ""
    ): String = withContext(Dispatchers.IO) {
        val token = requireToken()
        val driveFolderId = ensureDocFlowFolder()
        val metadata = JSONObject()
            .put("name", sanitizePdfName(title))
            .put("parents", JSONArray().put(driveFolderId))
            .put("mimeType", "application/pdf")
            .put(
                "appProperties",
                JSONObject()
                    .put("docflowId", docId)
                    .put("docflowType", "pdf")
                    .put("title", title.take(100))
                    .put("folderId", folderIdMeta)
                    .put("starred", "0")
                    .put("pageCount", pageCount.coerceIn(1, 5000).toString())
                    .put("sourceType", sourceType)
                    .put("lastPlatform", "android")
            )

        val boundary = "docflow_android_\${System.currentTimeMillis()}"
        val payload = buildMultipart(boundary, metadata.toString(), "application/pdf", pdfBytes)
        val url = "\$DRIVE_UPLOAD_BASE/files?uploadType=multipart&fields=id"
        val res = JSONObject(
            executeRequest(url, "POST", token, "multipart/related; boundary=\$boundary", payload)
        )
        res.getString("id")
    }

    /**
     * Overwrites an existing PDF in Google Drive.
     * IMPORTANT: Always confirm with the user via an AlertDialog before calling this method.
     */
    suspend fun overwritePdfInDrive(
        driveFileId: String,
        docId: String,
        title: String,
        pdfBytes: ByteArray,
        pageCount: Int
    ): String = withContext(Dispatchers.IO) {
        val token = requireToken()
        val metadata = JSONObject()
            .put("name", sanitizePdfName(title))
            .put("mimeType", "application/pdf")
            .put(
                "appProperties",
                JSONObject()
                    .put("docflowId", docId)
                    .put("docflowType", "pdf")
                    .put("title", title.take(100))
                    .put("pageCount", pageCount.coerceIn(1, 5000).toString())
                    .put("lastPlatform", "android")
            )

        val boundary = "docflow_android_\${System.currentTimeMillis()}"
        val payload = buildMultipart(boundary, metadata.toString(), "application/pdf", pdfBytes)
        val url = "\$DRIVE_UPLOAD_BASE/files/\${encode(driveFileId)}?uploadType=multipart&fields=id"
        val res = JSONObject(
            executeRequest(url, "PATCH", token, "multipart/related; boundary=\$boundary", payload)
        )
        res.getString("id")
    }

    /**
     * Downloads raw PDF bytes directly from Google Drive (no chunking, instant open on Android).
     */
    suspend fun downloadPdfFromDrive(driveFileId: String): ByteArray = withContext(Dispatchers.IO) {
        val token = requireToken()
        val url = "\$DRIVE_API_BASE/files/\${encode(driveFileId)}?alt=media"
        executeBinaryGet(url, token)
    }

    /**
     * Deletes a PDF file from Google Drive.
     * IMPORTANT: Always confirm with the user via an AlertDialog before calling this method.
     */
    suspend fun deleteFileFromDrive(driveFileId: String) = withContext(Dispatchers.IO) {
        val token = requireToken()
        val url = "\$DRIVE_API_BASE/files/\${encode(driveFileId)}"
        executeRequest(url, "DELETE", token)
    }

    fun currentAndroidDeviceInfo(uid: String, email: String): JSONObject {
        val now = System.currentTimeMillis()
        val deviceId = "android_\${Build.MODEL.replace(Regex("[^a-zA-Z0-9_-]"), "_")}"
        return JSONObject()
            .put("id", deviceId)
            .put("ownerId", uid)
            .put("platform", "android")
            .put("deviceName", "\${Build.MANUFACTURER} \${Build.MODEL}".take(120))
            .put("email", email)
            .put("appVersion", "2.0.0-drive")
            .put("lastActiveAtMs", now)
            .put("createdAtMs", now)
    }

    private fun buildMultipart(
        boundary: String,
        metadataJson: String,
        contentType: String,
        bytes: ByteArray
    ): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(("--\$boundary\\r\\nContent-Type: application/json; charset=UTF-8\\r\\n\\r\\n\$metadataJson\\r\\n").toByteArray(Charsets.UTF_8))
        out.write(("--\$boundary\\r\\nContent-Type: \$contentType\\r\\n\\r\\n").toByteArray(Charsets.UTF_8))
        out.write(bytes)
        out.write(("\\r\\n--\$boundary--").toByteArray(Charsets.UTF_8))
        return out.toByteArray()
    }

    private fun executeRequest(
        urlStr: String,
        method: String,
        token: String,
        contentType: String? = null,
        body: ByteArray? = null
    ): String {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = if (method == "PATCH") "POST" else method
            if (method == "PATCH") {
                setRequestProperty("X-HTTP-Method-Override", "PATCH")
            }
            setRequestProperty("Authorization", "Bearer \$token")
            contentType?.let { setRequestProperty("Content-Type", it) }
            if (body != null) {
                doOutput = true
                outputStream.use { it.write(body) }
            }
        }
        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
        conn.disconnect()
        if (code !in 200..299) {
            throw IllegalStateException("Google Drive API error (\$code): \$text")
        }
        return text
    }

    private fun executeBinaryGet(urlStr: String, token: String): ByteArray {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            setRequestProperty("Authorization", "Bearer \$token")
        }
        val code = conn.responseCode
        if (code !in 200..299) {
            val err = conn.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
            conn.disconnect()
            throw IllegalStateException("Google Drive download error (\$code): \$err")
        }
        val bytes = conn.inputStream.use { it.readBytes() }
        conn.disconnect()
        return bytes
    }
}
`;

export const DeviceSyncModal: React.FC<DeviceSyncModalProps> = ({
  open,
  onClose,
  user,
  driveConnected,
  devices,
  currentDeviceId,
  isOnline,
  syncing,
  keepLoggedIn,
  onToggleKeepLoggedIn,
  onSignIn,
  onSyncNow,
  onRemoveDevice,
}) => {
  const [tab, setTab] = useState<ModalTab>('devices');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const handleDownloadKotlin = () => {
    const blob = new Blob([KOTLIN_DRIVE_SYNC_REPOSITORY], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, 'DocFlowDriveSyncRepository.kt', 'text/plain');
  };

  const handleDownloadConfigJson = () => {
    const syncConfig = {
      cloudProjectId: firebaseConfig.projectId,
      webOAuthClientId: firebaseConfig.oAuthClientId,
      appId: firebaseConfig.appId,
      authDomain: firebaseConfig.authDomain,
      googleDrive: {
        apiEndpoint: 'https://www.googleapis.com/drive/v3',
        uploadEndpoint: 'https://www.googleapis.com/upload/drive/v3',
        scope: DRIVE_SCOPE,
        folderName: DOCFLOW_DRIVE_FOLDER_NAME,
        workspaceIndexFile: DOCFLOW_WORKSPACE_INDEX_FILE,
      },
    };
    const blob = new Blob([JSON.stringify(syncConfig, null, 2)], { type: 'application/json' });
    triggerDownload(blob, 'docflow-drive-sync-config.json', 'application/json');
  };

  const webAppUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const formatLastSeen = (ms: number) => {
    if (!ms) return 'Active now';
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return 'Active now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(ms).toLocaleDateString();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Google Drive Sync (Web &amp; Android)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              All PDFs and workspace data are saved directly in your Google Drive &ldquo;{DOCFLOW_DRIVE_FOLDER_NAME}&rdquo; folder with your Google Drive access rights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-1 bg-slate-50">
          <button
            type="button"
            onClick={() => setTab('devices')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === 'devices'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            Google Drive &amp; Devices ({devices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('android-sdk')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === 'android-sdk'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Android Drive SDK Bridge
          </button>
          <button
            type="button"
            onClick={() => setTab('mobile-web')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === 'mobile-web'
                ? 'border-blue-600 text-blue-700 bg-white rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Open on Android Phone
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'devices' && (
            <>
              {!user || !driveConnected ? (
                <div className="p-6 border border-slate-200 rounded-xl bg-slate-50 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    {user
                      ? 'Reconnect Google Drive to sync files across Web & Android'
                      : 'Sign in with Google to save PDFs directly in your Google Drive'}
                  </p>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    Your local PDFs remain cached offline on this device. Connecting Google Drive saves files directly into your &ldquo;My Drive / {DOCFLOW_DRIVE_FOLDER_NAME}&rdquo; folder with zero Firebase file storage limits.
                  </p>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={keepLoggedIn}
                      onChange={(e) => onToggleKeepLoggedIn(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-medium">
                      Keep me logged in to Google Drive until I sign out
                    </span>
                  </label>
                  <div className="flex justify-center pt-1">
                    <GoogleSignInButton
                      onClick={onSignIn}
                      label={user ? 'Reconnect Google Drive' : 'Sign in with Google'}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs text-slate-500">Connected Google Drive Account</div>
                        <div className="text-sm font-semibold text-slate-900">{user.email}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Folder: My Drive / {DOCFLOW_DRIVE_FOLDER_NAME}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onSyncNow}
                        disabled={!isOnline || syncing}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                        {syncing ? 'Syncing...' : 'Sync Drive Now'}
                      </button>
                    </div>
                    <label className="pt-2.5 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={keepLoggedIn}
                        onChange={(e) => onToggleKeepLoggedIn(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="font-medium">
                        Keep me logged in to Google Drive until I sign out
                      </span>
                    </label>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">
                      Connected Devices Sharing This Google Drive Folder
                    </div>
                    {devices.length === 0 ? (
                      <div className="p-4 border border-slate-200 rounded-lg text-xs text-slate-500">
                        This browser session is connected to Google Drive.
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                        {devices.map((dev) => {
                          const isCurrent = dev.id === currentDeviceId;
                          return (
                            <div
                              key={dev.id}
                              className="px-4 py-3 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                                  {dev.platform === 'android' ? (
                                    <Smartphone className="w-4 h-4 text-emerald-700" />
                                  ) : (
                                    <Globe className="w-4 h-4 text-blue-600" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 truncate">
                                    {dev.deviceName}
                                    {isCurrent ? ' (This device)' : ''}
                                  </div>
                                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                    <span className="capitalize">{dev.platform}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{formatLastSeen(dev.lastActiveAtMs)}</span>
                                  </div>
                                </div>
                              </div>

                              {!isCurrent && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveDevice(dev.id)}
                                  title="Disconnect device"
                                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {tab === 'android-sdk' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-600 leading-relaxed">
                Configure your native DocFlow Android app with the Google Cloud project and Drive API settings below so both Android and Web save and open PDFs directly from the user&rsquo;s <strong>My Drive / {DOCFLOW_DRIVE_FOLDER_NAME}</strong> folder.
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                {[
                  { key: 'project', label: 'Google Cloud Project ID (Drive API Enabled)', val: firebaseConfig.projectId },
                  { key: 'oauth', label: 'Web OAuth Client ID', val: firebaseConfig.oAuthClientId },
                  { key: 'scope', label: 'Google Drive Access Scope', val: DRIVE_SCOPE },
                  { key: 'folder', label: 'Shared Google Drive Folder', val: `My Drive / ${DOCFLOW_DRIVE_FOLDER_NAME}` },
                ].map((row) => (
                  <div key={row.key} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">{row.label}</div>
                      <div className="text-xs font-mono text-slate-900 truncate">{row.val}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(row.key, row.val)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md shrink-0"
                    >
                      {copiedKey === row.key ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadKotlin}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download DocFlowDriveSyncRepository.kt
                </button>
                <button
                  type="button"
                  onClick={handleDownloadConfigJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download docflow-drive-sync-config.json
                </button>
                <button
                  type="button"
                  onClick={() => copyText('kotlin', KOTLIN_DRIVE_SYNC_REPOSITORY)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                >
                  {copiedKey === 'kotlin' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'kotlin' ? 'Kotlin Copied' : 'Copy Kotlin Code'}
                </button>
              </div>

              <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
                {KOTLIN_DRIVE_SYNC_REPOSITORY}
              </pre>
            </div>
          )}

          {tab === 'mobile-web' && (
            <div className="space-y-4">
              <div className="p-4 border border-emerald-200 rounded-xl bg-emerald-50/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    Standalone Offline Android Reader App (.apk)
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                    100% Offline
                  </span>
                </div>
                <p className="text-xs text-emerald-900/80 leading-relaxed">
                  Install the standalone Android app for offline PDF viewing, highlighting, 128-bit password lock, eSign &amp; certificate signing, fast Google Tesseract OCR, and Telugu/Hindi/Tamil voice reading aloud.
                </p>
                <button
                  type="button"
                  onClick={() => void downloadLatestReaderAsset('android')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Android Offline Reader (.apk)
                </button>
              </div>

              <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-2">
                <div className="text-xs font-semibold text-slate-900">
                  Instant Android Browser &amp; Home Screen Google Drive Sync
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Open this URL in Chrome on your Android phone, tap &ldquo;Sign in with Google&rdquo; with{' '}
                  <strong>{user?.email || 'your Google account'}</strong>, and use &ldquo;Add to Home screen&rdquo; to access and save all your PDFs directly in Google Drive from Android and Desktop.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    readOnly
                    value={webAppUrl}
                    className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => copyText('url', webAppUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
                  >
                    {copiedKey === 'url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'url' ? 'Copied' : 'Copy URL'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
