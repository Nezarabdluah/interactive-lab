# Security Policy

## Architectural Safeguards

Interactive Lab enforces defense-in-depth across its repository pipeline and browser runtime:

1. **Sandboxed Experiment Execution:** Standalone HTML simulations render inside an isolated iframe (`sandbox="allow-scripts allow-pointer-lock allow-downloads"`, `referrerPolicy="no-referrer"`) without `allow-same-origin` or `allow-top-navigation`, preventing simulations from reading parent storage, cookies, or redirecting the host site.
2. **Pull-Request-Only Release Governance:** Automated releases from the private vault never push directly to `main`. Every release opens a Pull Request gated by `CODEOWNERS`, Branch Protection, and automated CI checks.
3. **Automated Security Gate (`npm run verify:governance`):** Every push and Pull Request is scanned for accidental secret leaks, oversized payloads (>2 MB), unverified external script hosts, unsafe parent-frame patterns, and broken catalog paths.
4. **Edge Security Headers (`public/_headers`):** Cloudflare Pages serves strict `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` headers.

## Reporting a Vulnerability

If you discover a security issue in Interactive Lab or any published simulation, please open a private security advisory on GitHub at:
`https://github.com/Nezarabdluah/interactive-lab/security/advisories/new`

Please do not post exploit details in public issues before a fix is released.
