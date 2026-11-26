package com.aakash.jitterbug

import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.net.ServerSocket
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class QrLoginTest {
    private val code = "a".repeat(64)
    private val cookie = "jb_session=" + "b".repeat(64)
    private fun payload(server: String = "https://reskon.example") = JSONObject()
        .put("reskon", 1).put("kind", "phone-login").put("server", server).put("code", code).put("username", "alex")

    private fun rejects(raw: String) {
        try { QrLogin.parse(raw); fail("QR code should have been rejected") } catch (_: IllegalArgumentException) { }
    }

    @Test fun acceptsVersionedPayloadAndNormalisesOrigin() {
        val parsed = QrLogin.parse(payload("HTTPS://Reskon.Example:8443/").toString())
        assertEquals("https://reskon.example:8443", parsed.server)
        assertEquals("alex", parsed.username)
        assertEquals(code, parsed.code)
        assertFalse(parsed.toString().contains(code))
        assertEquals("http://[::1]:8080", QrLogin.parse(payload("http://[::1]:8080").toString()).server)
    }

    @Test fun rejectsNonLoginCodesMissingAccountAndBadSecrets() {
        listOf("https://reskon.example", "not json", "[]", payload().toString() + "{}", "x".repeat(4097)).forEach(::rejects)
        listOf(payload().put("reskon", "1"), payload().put("reskon", 2), payload().put("kind", "other"),
            payload().put("code", "A".repeat(64)), payload().put("code", "a".repeat(63)), payload().put("code", 42),
            payload().put("server", 42), payload().put("username", "alex\nadmin"), payload().put("username", true))
            .forEach { rejects(it.toString()) }
        val missingAccount = payload(); missingAccount.remove("username"); rejects(missingAccount.toString())
    }

    @Test fun refusesPathsQueriesCredentialsFragmentsAndOtherSchemes() {
        listOf("file:///data/secret", "javascript:alert(1)", "intent://reskon", "reskon.example", "//reskon.example",
            "http://user:pass@reskon.example", "http://reskon.example/api/auth/login", "https://reskon.example?code=secret",
            "https://reskon.example#secret", "http://reskon.example:0", "http://reskon.example:65536", "http://reskon.example/../",
            "https://reskon.example\\evil", "https://reskon.example/%2f", "https://reskon.example/ ", "https:///host")
            .forEach { rejects(payload(it).toString()) }
    }

    @Test fun validatesAuthenticatedAccountAndSessionBeforeKeepingThem() {
        val response = """{"user":{"username":"alex"}}"""
        assertEquals("alex", qrSession(response, cookie, "alex").username)
        assertEquals(cookie, qrSession(response, cookie, "alex").cookie)
        assertFalse(qrSession(response, cookie, "alex").toString().contains(cookie))
        listOf<Pair<String, String?>>(response to null, response to "other=abc", "{}" to cookie,
            """{"user":{"username":"other"}}""" to cookie).forEach { (body, session) ->
            try { qrSession(body, session, "alex"); fail("Invalid sign-in accepted") } catch (_: IllegalArgumentException) { }
        }
    }

    @Test fun redeemsAtFixedRouteAndKeepsReturnedSession() = runBlocking {
        reply(200, "Set-Cookie: $cookie; Path=/; HttpOnly\r\n", """{"user":{"username":"alex"}}""") { server, request ->
            val signedIn = Sync.redeemQr(QrLogin.parse(payload(server).toString()))
            assertEquals("alex", signedIn.username)
            assertEquals(cookie, signedIn.cookie)
            val sent = request()
            assertTrue(sent.startsWith("POST /api/auth/qr/redeem HTTP/1.1"))
            assertEquals(code, JSONObject(sent.substringAfter("\r\n\r\n")).getString("code"))
        }
    }

    @Test fun refusesRedirectsAndUsedCodes() = runBlocking {
        for (status in listOf(302, 401, 410, 429)) {
            reply(status, "Location: http://127.0.0.1:1/stolen\r\n", "{}") { server, request ->
                try { Sync.redeemQr(QrLogin.parse(payload(server).toString())); fail("Failed redemption accepted") }
                catch (e: Exception) { assertFalse(e.message.orEmpty().contains(code)) }
                assertTrue(request().startsWith("POST /api/auth/qr/redeem HTTP/1.1"))
            }
        }
    }

    private suspend fun reply(status: Int, headers: String, body: String, block: suspend (String, () -> String) -> Unit) {
        ServerSocket(0, 1, java.net.InetAddress.getByName("127.0.0.1")).use { socket ->
            val executor = Executors.newSingleThreadExecutor()
            val incoming = executor.submit<String> {
                socket.accept().use { connection ->
                    connection.soTimeout = 3000
                    val input = connection.getInputStream()
                    val collected = java.io.ByteArrayOutputStream()
                    var suffix = ""
                    while (!suffix.endsWith("\r\n\r\n")) {
                        val next = input.read(); check(next >= 0); collected.write(next)
                        suffix = (suffix + next.toChar()).takeLast(4)
                    }
                    val head = collected.toString("UTF-8")
                    val length = Regex("Content-Length: (\\d+)", RegexOption.IGNORE_CASE).find(head)!!.groupValues[1].toInt()
                    repeat(length) { collected.write(input.read()) }
                    val bytes = body.toByteArray()
                    connection.getOutputStream().write("HTTP/1.1 $status Response\r\n${headers}Content-Length: ${bytes.size}\r\nConnection: close\r\n\r\n".toByteArray() + bytes)
                    collected.toString("UTF-8")
                }
            }
            try { block("http://127.0.0.1:${socket.localPort}") { incoming.get(4, TimeUnit.SECONDS) } }
            finally { executor.shutdownNow() }
        }
    }
}
