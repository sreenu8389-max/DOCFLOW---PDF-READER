import{o as e}from"./rolldown-runtime-DUjHZjTj.js";import{r as t,t as n}from"./vendor-react-B0inm53V.js";import{A as r,F as i,N as a,O as o,P as s,j as c,k as l,n as u,t as d,v as f}from"./googleDrive-qU1VTYFK.js";import{t as p}from"./createLucideIcon-sdlMAeS6.js";import{M as m,c as h,et as g,l as _,pt as v}from"./index-H4-azO2T.js";var y=p(`code-xml`,[[`path`,{d:`m18 16 4-4-4-4`,key:`1inbqp`}],[`path`,{d:`m6 8-4 4 4 4`,key:`15zrgr`}],[`path`,{d:`m14.5 4-5 16`,key:`e7oirm`}]]),b=p(`globe`,[[`circle`,{cx:`12`,cy:`12`,r:`10`,key:`1mglay`}],[`path`,{d:`M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20`,key:`13o1zl`}],[`path`,{d:`M2 12h20`,key:`9i4pu4`}]]),x=e(t(),1),S=n(),C=`/app/applet/src/components/DeviceSyncModal.tsx`,w=f[0],T=`package com.docflow.android.sync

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
 * Saves and reads PDF files directly inside the user's Google Drive ("My Drive / ${d}")
 * using the Google Drive API v3 (no Firebase server file storage required).
 *
 * Prerequisites on Android:
 * 1. Enable Google Drive API in Cloud Project: ${o.projectId}
 * 2. Request Google OAuth access token via Google Identity Services AuthorizationClient
 *    with scope: "${w}"
 * 3. Present an explicit confirmation AlertDialog to the user before calling
 *    overwritePdfInDrive() or deleteFileFromDrive().
 */
class DocFlowDriveSyncRepository {

    companion object {
        const val CLOUD_PROJECT_ID = "${o.projectId}"
        const val WEB_OAUTH_CLIENT_ID = "${o.oAuthClientId}"
        const val DRIVE_SCOPE = "${w}"
        const val DRIVE_FOLDER_NAME = "${d}"
        const val WORKSPACE_INDEX_FILE = "${u}"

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
        return if (clean.lowercase().endsWith(".pdf")) clean else "$clean.pdf"
    }

    /**
     * Finds or creates the dedicated "DocFlow" folder in the user's Google Drive.
     */
    suspend fun ensureDocFlowFolder(): String = withContext(Dispatchers.IO) {
        cachedFolderId?.let { return@withContext it }
        val token = requireToken()
        val q = "name='$DRIVE_FOLDER_NAME' and mimeType='application/vnd.google-apps.folder' and trashed=false"
        val listUrl = "$DRIVE_API_BASE/files?q=\${encode(q)}&fields=\${encode("files(id,name)")}&spaces=drive&pageSize=10"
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
            executeRequest("$DRIVE_API_BASE/files?fields=id", "POST", token, "application/json; charset=UTF-8", body)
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
        val q = "'$folderId' in parents and trashed=false and mimeType='application/pdf'"
        val fields = "files(id,name,size,modifiedTime,webViewLink,appProperties)"
        val url = "$DRIVE_API_BASE/files?q=\${encode(q)}&fields=\${encode(fields)}&orderBy=modifiedTime%20desc&pageSize=200"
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
                        docflowId = props?.optString("docflowId")?.takeIf { it.isNotBlank() } ?: "drive_$driveId",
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
        val url = "$DRIVE_UPLOAD_BASE/files?uploadType=multipart&fields=id"
        val res = JSONObject(
            executeRequest(url, "POST", token, "multipart/related; boundary=$boundary", payload)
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
        val url = "$DRIVE_UPLOAD_BASE/files/\${encode(driveFileId)}?uploadType=multipart&fields=id"
        val res = JSONObject(
            executeRequest(url, "PATCH", token, "multipart/related; boundary=$boundary", payload)
        )
        res.getString("id")
    }

    /**
     * Downloads raw PDF bytes directly from Google Drive (no chunking, instant open on Android).
     */
    suspend fun downloadPdfFromDrive(driveFileId: String): ByteArray = withContext(Dispatchers.IO) {
        val token = requireToken()
        val url = "$DRIVE_API_BASE/files/\${encode(driveFileId)}?alt=media"
        executeBinaryGet(url, token)
    }

    /**
     * Deletes a PDF file from Google Drive.
     * IMPORTANT: Always confirm with the user via an AlertDialog before calling this method.
     */
    suspend fun deleteFileFromDrive(driveFileId: String) = withContext(Dispatchers.IO) {
        val token = requireToken()
        val url = "$DRIVE_API_BASE/files/\${encode(driveFileId)}"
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
        out.write(("--$boundary\\r\\nContent-Type: application/json; charset=UTF-8\\r\\n\\r\\n$metadataJson\\r\\n").toByteArray(Charsets.UTF_8))
        out.write(("--$boundary\\r\\nContent-Type: $contentType\\r\\n\\r\\n").toByteArray(Charsets.UTF_8))
        out.write(bytes)
        out.write(("\\r\\n--$boundary--").toByteArray(Charsets.UTF_8))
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
            setRequestProperty("Authorization", "Bearer $token")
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
            throw IllegalStateException("Google Drive API error ($code): $text")
        }
        return text
    }

    private fun executeBinaryGet(urlStr: String, token: String): ByteArray {
        val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            setRequestProperty("Authorization", "Bearer $token")
        }
        val code = conn.responseCode
        if (code !in 200..299) {
            val err = conn.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
            conn.disconnect()
            throw IllegalStateException("Google Drive download error ($code): $err")
        }
        val bytes = conn.inputStream.use { it.readBytes() }
        conn.disconnect()
        return bytes
    }
}
`,E=({open:e,onClose:t,user:n,driveConnected:f,devices:p,currentDeviceId:E,isOnline:D,syncing:O,keepLoggedIn:k,onToggleKeepLoggedIn:A,onSignIn:j,onSyncNow:M,onRemoveDevice:N})=>{let[P,F]=(0,x.useState)(`devices`),[I,L]=(0,x.useState)(null);if(!e)return null;let R=async(e,t)=>{try{await navigator.clipboard.writeText(t),L(e),setTimeout(()=>L(null),1800)}catch{}},z=()=>{let e=new Blob([T],{type:`text/plain;charset=utf-8`});m(e,`DocFlowDriveSyncRepository.kt`,`text/plain`)},B=()=>{let e={cloudProjectId:o.projectId,webOAuthClientId:o.oAuthClientId,appId:o.appId,authDomain:o.authDomain,googleDrive:{apiEndpoint:`https://www.googleapis.com/drive/v3`,uploadEndpoint:`https://www.googleapis.com/upload/drive/v3`,scope:w,folderName:d,workspaceIndexFile:u}},t=new Blob([JSON.stringify(e,null,2)],{type:`application/json`});m(t,`docflow-drive-sync-config.json`,`application/json`)},V=typeof window<`u`?window.location.origin:``,H=e=>{if(!e)return`Active now`;let t=Math.max(0,Math.floor((Date.now()-e)/1e3));return t<60?`Active now`:t<3600?`${Math.floor(t/60)}m ago`:t<86400?`${Math.floor(t/3600)}h ago`:new Date(e).toLocaleDateString()};return(0,S.jsxDEV)(`div`,{className:`fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4`,children:(0,S.jsxDEV)(`div`,{className:`bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl`,children:[(0,S.jsxDEV)(`div`,{className:`px-5 py-4 border-b border-slate-200 flex items-center justify-between`,children:[(0,S.jsxDEV)(`div`,{children:[(0,S.jsxDEV)(`h3`,{className:`text-base font-semibold text-slate-900`,children:`Google Drive Sync (Web & Android)`},void 0,!1,{fileName:C,lineNumber:416,columnNumber:13},void 0),(0,S.jsxDEV)(`p`,{className:`text-xs text-slate-500 mt-0.5`,children:[`All PDFs and workspace data are saved directly in your Google Drive “`,d,`” folder with your Google Drive access rights.`]},void 0,!0,{fileName:C,lineNumber:419,columnNumber:13},void 0)]},void 0,!0,{fileName:C,lineNumber:415,columnNumber:11},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:t,className:`p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900`,children:(0,S.jsxDEV)(l,{className:`w-4 h-4`},void 0,!1,{fileName:C,lineNumber:428,columnNumber:13},void 0)},void 0,!1,{fileName:C,lineNumber:423,columnNumber:11},void 0)]},void 0,!0,{fileName:C,lineNumber:414,columnNumber:9},void 0),(0,S.jsxDEV)(`div`,{className:`px-5 pt-3 border-b border-slate-200 flex items-center gap-1 bg-slate-50`,children:[(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>F(`devices`),className:`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${P===`devices`?`border-blue-600 text-blue-700 bg-white rounded-t-lg`:`border-transparent text-slate-600 hover:text-slate-900`}`,children:[(0,S.jsxDEV)(v,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:443,columnNumber:13},void 0),`Google Drive & Devices (`,p.length,`)`]},void 0,!0,{fileName:C,lineNumber:434,columnNumber:11},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>F(`android-sdk`),className:`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${P===`android-sdk`?`border-blue-600 text-blue-700 bg-white rounded-t-lg`:`border-transparent text-slate-600 hover:text-slate-900`}`,children:[(0,S.jsxDEV)(y,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:455,columnNumber:13},void 0),`Android Drive SDK Bridge`]},void 0,!0,{fileName:C,lineNumber:446,columnNumber:11},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>F(`mobile-web`),className:`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${P===`mobile-web`?`border-blue-600 text-blue-700 bg-white rounded-t-lg`:`border-transparent text-slate-600 hover:text-slate-900`}`,children:[(0,S.jsxDEV)(g,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:467,columnNumber:13},void 0),`Open on Android Phone`]},void 0,!0,{fileName:C,lineNumber:458,columnNumber:11},void 0)]},void 0,!0,{fileName:C,lineNumber:433,columnNumber:9},void 0),(0,S.jsxDEV)(`div`,{className:`flex-1 overflow-y-auto p-5 space-y-5`,children:[P===`devices`&&(0,S.jsxDEV)(S.Fragment,{children:!n||!f?(0,S.jsxDEV)(`div`,{className:`p-6 border border-slate-200 rounded-xl bg-slate-50 text-center space-y-3`,children:[(0,S.jsxDEV)(`p`,{className:`text-sm font-medium text-slate-900`,children:n?`Reconnect Google Drive to sync files across Web & Android`:`Sign in with Google to save PDFs directly in your Google Drive`},void 0,!1,{fileName:C,lineNumber:478,columnNumber:19},void 0),(0,S.jsxDEV)(`p`,{className:`text-xs text-slate-600 max-w-md mx-auto`,children:[`Your local PDFs remain cached offline on this device. Connecting Google Drive saves files directly into your “My Drive / `,`DocFlow`,`” folder with zero Firebase file storage limits.`]},void 0,!0,{fileName:C,lineNumber:483,columnNumber:19},void 0),(0,S.jsxDEV)(`label`,{className:`inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none pt-1`,children:[(0,S.jsxDEV)(`input`,{type:`checkbox`,checked:k,onChange:e=>A(e.target.checked),className:`h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500`},void 0,!1,{fileName:C,lineNumber:487,columnNumber:21},void 0),(0,S.jsxDEV)(`span`,{className:`font-medium`,children:`Keep me logged in to Google Drive until I sign out`},void 0,!1,{fileName:C,lineNumber:493,columnNumber:21},void 0)]},void 0,!0,{fileName:C,lineNumber:486,columnNumber:19},void 0),(0,S.jsxDEV)(`div`,{className:`flex justify-center pt-1`,children:(0,S.jsxDEV)(h,{onClick:j,label:n?`Reconnect Google Drive`:`Sign in with Google`},void 0,!1,{fileName:C,lineNumber:498,columnNumber:21},void 0)},void 0,!1,{fileName:C,lineNumber:497,columnNumber:19},void 0)]},void 0,!0,{fileName:C,lineNumber:477,columnNumber:17},void 0):(0,S.jsxDEV)(S.Fragment,{children:[(0,S.jsxDEV)(`div`,{className:`p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3`,children:[(0,S.jsxDEV)(`div`,{className:`flex flex-wrap items-center justify-between gap-3`,children:[(0,S.jsxDEV)(`div`,{className:`space-y-0.5`,children:[(0,S.jsxDEV)(`div`,{className:`text-xs text-slate-500`,children:`Connected Google Drive Account`},void 0,!1,{fileName:C,lineNumber:509,columnNumber:25},void 0),(0,S.jsxDEV)(`div`,{className:`text-sm font-semibold text-slate-900`,children:n.email},void 0,!1,{fileName:C,lineNumber:510,columnNumber:25},void 0),(0,S.jsxDEV)(`div`,{className:`text-[11px] font-mono text-slate-500`,children:[`Folder: My Drive / `,`DocFlow`]},void 0,!0,{fileName:C,lineNumber:511,columnNumber:25},void 0)]},void 0,!0,{fileName:C,lineNumber:508,columnNumber:23},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:M,disabled:!D||O,className:`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap`,children:[(0,S.jsxDEV)(c,{className:`w-3.5 h-3.5 ${O?`animate-spin`:``}`},void 0,!1,{fileName:C,lineNumber:521,columnNumber:25},void 0),O?`Syncing...`:`Sync Drive Now`]},void 0,!0,{fileName:C,lineNumber:515,columnNumber:23},void 0)]},void 0,!0,{fileName:C,lineNumber:507,columnNumber:21},void 0),(0,S.jsxDEV)(`label`,{className:`pt-2.5 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none`,children:[(0,S.jsxDEV)(`input`,{type:`checkbox`,checked:k,onChange:e=>A(e.target.checked),className:`h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500`},void 0,!1,{fileName:C,lineNumber:526,columnNumber:23},void 0),(0,S.jsxDEV)(`span`,{className:`font-medium`,children:`Keep me logged in to Google Drive until I sign out`},void 0,!1,{fileName:C,lineNumber:532,columnNumber:23},void 0)]},void 0,!0,{fileName:C,lineNumber:525,columnNumber:21},void 0)]},void 0,!0,{fileName:C,lineNumber:506,columnNumber:19},void 0),(0,S.jsxDEV)(`div`,{className:`space-y-2.5`,children:[(0,S.jsxDEV)(`div`,{className:`text-xs font-semibold text-slate-700`,children:`Connected Devices Sharing This Google Drive Folder`},void 0,!1,{fileName:C,lineNumber:539,columnNumber:21},void 0),p.length===0?(0,S.jsxDEV)(`div`,{className:`p-4 border border-slate-200 rounded-lg text-xs text-slate-500`,children:`This browser session is connected to Google Drive.`},void 0,!1,{fileName:C,lineNumber:543,columnNumber:23},void 0):(0,S.jsxDEV)(`div`,{className:`border border-slate-200 rounded-xl divide-y divide-slate-100`,children:p.map(e=>{let t=e.id===E;return(0,S.jsxDEV)(`div`,{className:`px-4 py-3 flex items-center justify-between gap-3`,children:[(0,S.jsxDEV)(`div`,{className:`flex items-center gap-3 min-w-0`,children:[(0,S.jsxDEV)(`div`,{className:`w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0`,children:e.platform===`android`?(0,S.jsxDEV)(g,{className:`w-4 h-4 text-emerald-700`},void 0,!1,{fileName:C,lineNumber:558,columnNumber:37},void 0):(0,S.jsxDEV)(b,{className:`w-4 h-4 text-blue-600`},void 0,!1,{fileName:C,lineNumber:560,columnNumber:37},void 0)},void 0,!1,{fileName:C,lineNumber:556,columnNumber:33},void 0),(0,S.jsxDEV)(`div`,{className:`min-w-0`,children:[(0,S.jsxDEV)(`div`,{className:`text-xs font-semibold text-slate-900 truncate`,children:[e.deviceName,t?` (This device)`:``]},void 0,!0,{fileName:C,lineNumber:564,columnNumber:35},void 0),(0,S.jsxDEV)(`div`,{className:`text-[11px] text-slate-500 flex items-center gap-1.5`,children:[(0,S.jsxDEV)(`span`,{className:`capitalize`,children:e.platform},void 0,!1,{fileName:C,lineNumber:569,columnNumber:37},void 0),(0,S.jsxDEV)(`span`,{"aria-hidden":`true`,children:`·`},void 0,!1,{fileName:C,lineNumber:570,columnNumber:37},void 0),(0,S.jsxDEV)(`span`,{children:H(e.lastActiveAtMs)},void 0,!1,{fileName:C,lineNumber:571,columnNumber:37},void 0)]},void 0,!0,{fileName:C,lineNumber:568,columnNumber:35},void 0)]},void 0,!0,{fileName:C,lineNumber:563,columnNumber:33},void 0)]},void 0,!0,{fileName:C,lineNumber:555,columnNumber:31},void 0),!t&&(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>N(e.id),title:`Disconnect device`,className:`p-1.5 text-slate-400 hover:text-red-600 rounded-lg`,children:(0,S.jsxDEV)(r,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:583,columnNumber:35},void 0)},void 0,!1,{fileName:C,lineNumber:577,columnNumber:33},void 0)]},e.id,!0,{fileName:C,lineNumber:551,columnNumber:29},void 0)})},void 0,!1,{fileName:C,lineNumber:547,columnNumber:23},void 0)]},void 0,!0,{fileName:C,lineNumber:538,columnNumber:19},void 0)]},void 0,!0,{fileName:C,lineNumber:505,columnNumber:17},void 0)},void 0,!1,{fileName:C,lineNumber:475,columnNumber:13},void 0),P===`android-sdk`&&(0,S.jsxDEV)(`div`,{className:`space-y-4`,children:[(0,S.jsxDEV)(`div`,{className:`text-xs text-slate-600 leading-relaxed`,children:[`Configure your native DocFlow Android app with the Google Cloud project and Drive API settings below so both Android and Web save and open PDFs directly from the user’s `,(0,S.jsxDEV)(`strong`,{children:[`My Drive / `,`DocFlow`]},void 0,!0,{fileName:C,lineNumber:600,columnNumber:192},void 0),` folder.`]},void 0,!0,{fileName:C,lineNumber:599,columnNumber:15},void 0),(0,S.jsxDEV)(`div`,{className:`border border-slate-200 rounded-xl divide-y divide-slate-100`,children:[{key:`project`,label:`Google Cloud Project ID (Drive API Enabled)`,val:o.projectId},{key:`oauth`,label:`Web OAuth Client ID`,val:o.oAuthClientId},{key:`scope`,label:`Google Drive Access Scope`,val:w},{key:`folder`,label:`Shared Google Drive Folder`,val:`My Drive / DocFlow`}].map(e=>(0,S.jsxDEV)(`div`,{className:`px-4 py-2.5 flex items-center justify-between gap-3`,children:[(0,S.jsxDEV)(`div`,{className:`min-w-0`,children:[(0,S.jsxDEV)(`div`,{className:`text-[11px] text-slate-500`,children:e.label},void 0,!1,{fileName:C,lineNumber:612,columnNumber:23},void 0),(0,S.jsxDEV)(`div`,{className:`text-xs font-mono text-slate-900 truncate`,children:e.val},void 0,!1,{fileName:C,lineNumber:613,columnNumber:23},void 0)]},void 0,!0,{fileName:C,lineNumber:611,columnNumber:21},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>R(e.key,e.val),className:`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md shrink-0`,children:I===e.key?(0,S.jsxDEV)(S.Fragment,{children:[(0,S.jsxDEV)(i,{className:`w-3 h-3 text-emerald-600`},void 0,!1,{fileName:C,lineNumber:622,columnNumber:27},void 0),`Copied`]},void 0,!0,{fileName:C,lineNumber:621,columnNumber:25},void 0):(0,S.jsxDEV)(S.Fragment,{children:[(0,S.jsxDEV)(s,{className:`w-3 h-3`},void 0,!1,{fileName:C,lineNumber:627,columnNumber:27},void 0),`Copy`]},void 0,!0,{fileName:C,lineNumber:626,columnNumber:25},void 0)},void 0,!1,{fileName:C,lineNumber:615,columnNumber:21},void 0)]},e.key,!0,{fileName:C,lineNumber:610,columnNumber:19},void 0))},void 0,!1,{fileName:C,lineNumber:603,columnNumber:15},void 0),(0,S.jsxDEV)(`div`,{className:`flex flex-wrap items-center gap-2`,children:[(0,S.jsxDEV)(`button`,{type:`button`,onClick:z,className:`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap`,children:[(0,S.jsxDEV)(a,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:642,columnNumber:19},void 0),`Download DocFlowDriveSyncRepository.kt`]},void 0,!0,{fileName:C,lineNumber:637,columnNumber:17},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:B,className:`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap`,children:[(0,S.jsxDEV)(a,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:650,columnNumber:19},void 0),`Download docflow-drive-sync-config.json`]},void 0,!0,{fileName:C,lineNumber:645,columnNumber:17},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>R(`kotlin`,T),className:`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap`,children:[I===`kotlin`?(0,S.jsxDEV)(i,{className:`w-3.5 h-3.5 text-emerald-600`},void 0,!1,{fileName:C,lineNumber:658,columnNumber:45},void 0):(0,S.jsxDEV)(s,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:658,columnNumber:98},void 0),I===`kotlin`?`Kotlin Copied`:`Copy Kotlin Code`]},void 0,!0,{fileName:C,lineNumber:653,columnNumber:17},void 0)]},void 0,!0,{fileName:C,lineNumber:636,columnNumber:15},void 0),(0,S.jsxDEV)(`pre`,{className:`p-3.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed`,children:T},void 0,!1,{fileName:C,lineNumber:663,columnNumber:15},void 0)]},void 0,!0,{fileName:C,lineNumber:598,columnNumber:13},void 0),P===`mobile-web`&&(0,S.jsxDEV)(`div`,{className:`space-y-4`,children:[(0,S.jsxDEV)(`div`,{className:`p-4 border border-emerald-200 rounded-xl bg-emerald-50/70 space-y-2.5`,children:[(0,S.jsxDEV)(`div`,{className:`flex items-center justify-between gap-2`,children:[(0,S.jsxDEV)(`div`,{className:`text-xs font-bold text-emerald-950 flex items-center gap-1.5`,children:[(0,S.jsxDEV)(g,{className:`w-4 h-4 text-emerald-600`},void 0,!1,{fileName:C,lineNumber:674,columnNumber:21},void 0),`Standalone Offline Android Reader App (.apk)`]},void 0,!0,{fileName:C,lineNumber:673,columnNumber:19},void 0),(0,S.jsxDEV)(`span`,{className:`text-[10px] font-semibold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md`,children:`100% Offline`},void 0,!1,{fileName:C,lineNumber:677,columnNumber:19},void 0)]},void 0,!0,{fileName:C,lineNumber:672,columnNumber:17},void 0),(0,S.jsxDEV)(`p`,{className:`text-xs text-emerald-900/80 leading-relaxed`,children:`Install the standalone Android app for offline PDF viewing, highlighting, 128-bit password lock, eSign & certificate signing, fast Google Tesseract OCR, and Telugu/Hindi/Tamil voice reading aloud.`},void 0,!1,{fileName:C,lineNumber:681,columnNumber:17},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>void _(`android`),className:`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors`,children:[(0,S.jsxDEV)(a,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:689,columnNumber:19},void 0),`Download Android Offline Reader (.apk)`]},void 0,!0,{fileName:C,lineNumber:684,columnNumber:17},void 0)]},void 0,!0,{fileName:C,lineNumber:671,columnNumber:15},void 0),(0,S.jsxDEV)(`div`,{className:`p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-2`,children:[(0,S.jsxDEV)(`div`,{className:`text-xs font-semibold text-slate-900`,children:`Instant Android Browser & Home Screen Google Drive Sync`},void 0,!1,{fileName:C,lineNumber:695,columnNumber:17},void 0),(0,S.jsxDEV)(`p`,{className:`text-xs text-slate-600 leading-relaxed`,children:[`Open this URL in Chrome on your Android phone, tap “Sign in with Google” with`,` `,(0,S.jsxDEV)(`strong`,{children:n?.email||`your Google account`},void 0,!1,{fileName:C,lineNumber:700,columnNumber:19},void 0),`, and use “Add to Home screen” to access and save all your PDFs directly in Google Drive from Android and Desktop.`]},void 0,!0,{fileName:C,lineNumber:698,columnNumber:17},void 0),(0,S.jsxDEV)(`div`,{className:`flex items-center gap-2 pt-1`,children:[(0,S.jsxDEV)(`input`,{type:`text`,readOnly:!0,value:V,className:`flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-800`},void 0,!1,{fileName:C,lineNumber:703,columnNumber:19},void 0),(0,S.jsxDEV)(`button`,{type:`button`,onClick:()=>R(`url`,V),className:`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap`,children:[I===`url`?(0,S.jsxDEV)(i,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:714,columnNumber:44},void 0):(0,S.jsxDEV)(s,{className:`w-3.5 h-3.5`},void 0,!1,{fileName:C,lineNumber:714,columnNumber:80},void 0),I===`url`?`Copied`:`Copy URL`]},void 0,!0,{fileName:C,lineNumber:709,columnNumber:19},void 0)]},void 0,!0,{fileName:C,lineNumber:702,columnNumber:17},void 0)]},void 0,!0,{fileName:C,lineNumber:694,columnNumber:15},void 0)]},void 0,!0,{fileName:C,lineNumber:670,columnNumber:13},void 0)]},void 0,!0,{fileName:C,lineNumber:473,columnNumber:9},void 0)]},void 0,!0,{fileName:C,lineNumber:412,columnNumber:7},void 0)},void 0,!1,{fileName:C,lineNumber:411,columnNumber:5},void 0)};export{E as DeviceSyncModal};