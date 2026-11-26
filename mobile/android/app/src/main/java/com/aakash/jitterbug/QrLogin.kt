package com.aakash.jitterbug

import org.json.JSONObject
import org.json.JSONTokener
import java.net.URI
import java.util.Locale

/** A short-lived secret. Never log it or save it in screen/instance state. */
class QrLogin private constructor(val server: String, val code: String, val username: String) {
    override fun toString() = "QR sign-in for $server (code hidden)"

    companion object {
        fun parse(raw: String): QrLogin {
            require(raw.length <= 4096) { "This is not a Reskon sign-in QR code." }
            val json = try {
                val input = JSONTokener(raw)
                val value = input.nextValue()
                require(input.nextClean() == '\u0000' && value is JSONObject)
                value
            } catch (_: Exception) {
                throw IllegalArgumentException("This is not a Reskon sign-in QR code.")
            }
            require(json.opt("reskon") is Int && json.getInt("reskon") == 1 && json.opt("kind") == "phone-login") {
                "This is not a Reskon sign-in QR code."
            }
            val server = json.opt("server") as? String
                ?: throw IllegalArgumentException("The QR code has no valid server address.")
            val code = json.opt("code") as? String
            require(code != null && code.matches(Regex("[0-9a-f]{64}"))) { "The QR sign-in code is invalid. Generate a new code on your desktop." }
            val username = json.opt("username") as? String
                ?: throw IllegalArgumentException("The QR code must name the account. Generate a new code on your desktop.")
            require(username.matches(Regex("[a-z0-9][a-z0-9_.-]{1,31}"))) { "The QR account name is invalid." }
            return QrLogin(origin(server), code, username)
        }

        private fun origin(raw: String): String {
            val address = try { URI(raw) } catch (_: Exception) { null }
            require(address != null && raw.none { it.isWhitespace() || it.isISOControl() } &&
                address.scheme?.lowercase(Locale.ROOT) in listOf("http", "https") &&
                address.host != null && address.rawUserInfo == null && address.rawQuery == null && address.rawFragment == null &&
                address.rawPath in listOf("", "/") && (address.port == -1 || address.port in 1..65535)) {
                "The QR code must contain only a Reskon HTTP or HTTPS server address."
            }
            return URI(address.scheme.lowercase(Locale.ROOT), null, address.host.lowercase(Locale.ROOT), address.port, null, null, null).toASCIIString()
        }
    }
}

/** A normal remote session, kept only after the person confirms the connection. */
internal class QrSession(val username: String, val cookie: String) {
    override fun toString() = "QR sign-in session (cookie hidden)"
}

internal fun qrSession(body: String, cookie: String?, expectedUsername: String): QrSession {
    val username = try { JSONObject(body).getJSONObject("user").getString("username") }
        catch (_: Exception) { throw IllegalArgumentException("The server did not return a valid sign-in. Generate a new QR code.") }
    require(username.matches(Regex("[a-z0-9][a-z0-9_.-]{1,31}"))) { "The server did not return a valid account name." }
    require(username == expectedUsername) { "The QR account does not match the server's reply. Generate a new code on your own desktop." }
    require(cookie != null && cookie.matches(Regex("jb_session=[0-9a-f]{64}"))) { "The server did not return a valid sign-in cookie. Generate a new QR code." }
    return QrSession(username, cookie)
}
