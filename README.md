# Challenge: The CORS Credential Leak

Welcome to your GetIn Club Sandbox!

## P0 SECURITY — Cross-origin session hijacking

**CISO:** Attackers on `evil-phishing.com` are stealing session cookies and draining accounts. A developer "fixed" a frontend CORS error by **reflecting the `Origin` header** while keeping `Access-Control-Allow-Credentials: true`.

**Root cause:** Origin reflection + credentials = any website can read authenticated API responses.

---

## The trap

```javascript
// ❌ "Quick fix" — reflects attacker's origin back to the browser
return {
  'access-control-allow-origin': req.headers.Origin,
  'access-control-allow-credentials': 'true',
};
```

CORS is **browser enforcement**. If the server says it trusts `evil.com`, the browser sends cookies and lets malicious JS read the response.

---

## Your task

Fix **`secureCorsMiddleware()`** in **`cors_server.js`**:

1. Check if `origin` is in **`TRUSTED_ORIGINS`**
2. If trusted → return that origin + `access-control-allow-credentials: true`
3. If not trusted → return **`{}`** (no CORS headers)

Do **not** modify `TRUSTED_ORIGINS`, `MaliciousWebsite`, or `createApiHandler()`.

**Hint:**

```javascript
if (TRUSTED_ORIGINS.includes(origin)) {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
  };
}
return {};
```

---

## Expected monitor output (after fix)

```text
🟢 STRICT ALLOWLIST:
   evil-phishing.com → BLOCKED
   myapp.com → STOLEN

✅ CORS SECURED:
   Malicious origins blocked · trusted origins allowed
```

---

## Local setup

```bash
npm test
npm run simulate
```

---

## Workflow

1. Fix origin allowlist in `cors_server.js`.
2. Run `npm test`.
3. Commit, push, open a PR against `main`.

## Push as GitHub template

Repo name: **`template-node-cors-credential-leak`**

Enable **Settings → Template repository** after pushing to your org.

---

## Book vs Prod

| Book | Prod |
|------|------|
| "Add CORS middleware" | Reflecting Origin opens every site |
| CORS protects the server | CORS is browser-side — server must not lie |
| `*` blocked with credentials | Reflecting Origin bypasses that safety |

---

## Interview Tip

When asked how you configure CORS securely or what's dangerous about reflecting Origin, say: *"The most dangerous CORS misconfiguration is dynamically reflecting the incoming Origin header while allowing credentials. It completely bypasses the Same-Origin Policy, allowing any malicious website to make credentialed requests and read the responses. I solve this by implementing a strict Origin Allowlist. The middleware checks the incoming origin against a hardcoded list of trusted domains. If it's not on the list, the server returns no CORS headers, and the browser blocks the cross-origin request."*

---

## Key concepts

1. **Same-Origin Policy** — browsers block cross-origin reads by default.
2. **CORS** — server opt-in for specific origins.
3. **Credentials** — cookies require explicit trusted origin (never `*`).
4. **Origin reflection** — equivalent to trusting every website.
5. **Allowlist** — only `TRUSTED_ORIGINS` get CORS headers.
