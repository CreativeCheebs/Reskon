package com.aakash.jitterbug

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.journeyapps.barcodescanner.CaptureActivity
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import kotlinx.coroutines.launch

/** No code image, scan history, or returned secret is saved to disk. */
class QrCaptureActivity : CaptureActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        super.onCreate(savedInstanceState)
    }
}

@Composable
fun QrLoginButton(enabled: Boolean, onBusy: (Boolean) -> Unit, onError: (String?) -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var pending by remember { mutableStateOf<QrLogin?>(null) }
    var connecting by remember { mutableStateOf(false) }
    val scanner = rememberLauncherForActivityResult(ScanContract()) { result ->
        result.contents?.let { contents ->
            try { pending = QrLogin.parse(contents); onError(null) }
            catch (e: IllegalArgumentException) { onError(e.message) }
        }
    }
    fun scan() {
        scanner.launch(ScanOptions().setDesiredBarcodeFormats(ScanOptions.QR_CODE)
            .setPrompt("Scan the code in Reskon desktop Settings → Phone sign-in")
            .setBeepEnabled(false).setBarcodeImageEnabled(false)
            .setCaptureActivity(QrCaptureActivity::class.java).setOrientationLocked(false))
    }
    val cameraPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) scan()
        else onError("Camera access was not allowed. You can allow it in Android's app settings, or connect with your username and password.")
    }
    OutlinedButton(
        enabled = enabled && !connecting,
        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
        onClick = {
            onError(null)
            if (!ctx.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) {
                onError("This device has no camera. Connect with your username and password.")
            } else if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) scan()
            else cameraPermission.launch(Manifest.permission.CAMERA)
        },
    ) { T("Scan desktop QR code") }
    pending?.let { ticket ->
        AlertDialog(
            onDismissRequest = { if (!connecting) pending = null },
            title = { T("Connect this phone?") },
            text = {
                Column {
                    T(ticket.server)
                    Gap(8)
                    T("Account: ${ticket.username}")
                    Gap(12)
                    T("Only continue with a code you created on your own signed-in desktop. This will connect to this server and sync this phone's data both ways with that account.")
                    if ((Sync.live ?: Sync.state(ctx)).server != null) {
                        Gap(8)
                        T("This replaces the current sync connection. Existing data stays on this phone.", Palette.yellow)
                    }
                }
            },
            confirmButton = {
                TextButton(enabled = !connecting, onClick = {
                    connecting = true; onBusy(true); onError(null)
                    scope.launch {
                        try { Sync.connectQr(ctx, ticket) }
                        catch (e: Exception) { onError(e.message ?: "Could not sign in. Generate a new QR code and try again.") }
                        finally { pending = null; connecting = false; onBusy(false) }
                    }
                }) { T(if (connecting) "Connecting…" else "Connect") }
            },
            dismissButton = { TextButton(enabled = !connecting, onClick = { pending = null }) { T("Cancel") } },
        )
    }
}
